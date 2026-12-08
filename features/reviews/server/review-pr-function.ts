import { inngest } from "@/features/inngest/client";
import { prisma } from "@/lib/db";
import { buildCoverageNote, MAX_PR_CONTEXT_CHUNKS } from "./coverage-note";
import { getPullRequestFiles } from "./pr-files";
import { generateReview } from "./generate-review";
import { postPrComment } from "./post-pr-comment";
import { chunkPrFiles } from "../utils/chunk-code";
import { buildPrNamespace, saveChunksToPinecone, searchPrContext } from "./vector";
import { buildRepoNamespace } from "@/features/repo-sync/server/repo-sync";


const MAX_STORED_ERROR_LENGTH = 1000;

export const reviewPullRequest = inngest.createFunction(
    {
      id: "review-pull-request",
      triggers: { event: "github/pr.received" },
      // Runs only after every retry is exhausted, so the row never stays "processing" forever.
      onFailure: async ({ event, error }) => {
        await prisma.pullRequest.update({
          where: { id: event.data.event.data.pullRequestId },
          data: {
            status: "failed",
            reviewError: error.message.slice(0, MAX_STORED_ERROR_LENGTH),
          },
        });
      },
    },
    async ({ event, step }) => {
      const pullRequestId = event.data.pullRequestId;
  
      const pullRequest = await step.run("mark-processing", async () => {
        return prisma.pullRequest.update({
          where: { id: pullRequestId },
          // Clear any error from a previous attempt so a retry can't show a stale one.
          data: { status: "processing", reviewError: null },
        });
      });
  
      const { chunks, skippedPaths } = await step.run("breakdown-code", async () => {
        const { files, skippedPaths } = await getPullRequestFiles(
          pullRequest.installationId,
          pullRequest.repoFullName,
          pullRequest.prNumber
        );
  
        // Turn unified diffs into fixed-size chunks for embedding
        return { chunks: chunkPrFiles(pullRequest.prNumber, files), skippedPaths };
      });
  
      if (chunks.length === 0) {
        await step.run("mark-reviewed-no-code", async () => {
          await prisma.pullRequest.update({
            where: { id: pullRequestId },
            data: { status: "reviewed" },
          });
        });
  
        return { pullRequestId, status: "reviewed", reason: "no code to review" };
      }
  
      // PR namespace isolates this diff from other PRs and from repo-wide sync data
      const namespace = buildPrNamespace(
        pullRequest.repoFullName,
        pullRequest.prNumber
      );
  
      await step.run("save-vectors-to-pinecone", async () => {
        await saveChunksToPinecone(namespace, chunks);
      });
  
      // Pinecone needs a short delay before new vectors appear in search results
      await step.sleep("wait-for-vectors-to-index", "10s");
  
      // Extra context from the on-demand codebase sync, when the repo was synced
      const repoContextSnippets = await step.run("search-repo-context", async () => {
        const repoSync = await prisma.repoSync.findUnique({
          where: { repoFullName: pullRequest.repoFullName },
        });
  
        if (!repoSync || repoSync.status !== "synced") {
          return [];
        }
  
        const repoNamespace = buildRepoNamespace(pullRequest.repoFullName);
        return searchPrContext(repoNamespace, pullRequest.title);
      });
  
      // Ask for every chunk this PR produced, so a normal-sized diff is reviewed in
      // full instead of being sampled down to CONTEXT_RESULTS.
      const requestedChunks = Math.min(chunks.length, MAX_PR_CONTEXT_CHUNKS);
  
      const review = await step.run("generate-ai-review", async () => {
        const contextSnippets = await searchPrContext(
          namespace,
          pullRequest.title,
          requestedChunks
        );
  
        const text = await generateReview({
          repoFullName: pullRequest.repoFullName,
          title: pullRequest.title,
          contextSnippets,
          repoContextSnippets,
        });
  
        return text + buildCoverageNote(chunks.length, requestedChunks, skippedPaths);
      });
  
      await step.run("post-pr-comment", async () => {
        await postPrComment(
          pullRequest.installationId,
          pullRequest.repoFullName,
          pullRequest.prNumber,
          review
        );
      });
  
      await step.run("mark-reviewed", async () => {
        await prisma.pullRequest.update({
          where: { id: pullRequestId },
          data: {
            status: "reviewed",
            reviewComment: review,
            reviewedAt: new Date(),
          },
        });
      });
  
      return { pullRequestId, status: "reviewed" };
    }
  );
  