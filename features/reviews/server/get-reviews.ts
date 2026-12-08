import { startOfMonth } from "date-fns";

import { getUserInstallationId } from "@/features/github/server/installation";
import { prisma } from "@/lib/db";

const LIST_LIMIT = 50;

export type ReviewStats = {
  reposSynced: number;
  pullRequestsReviewed: number;
  reviewedThisMonth: number;
};

export type ReviewListItem = {
  id: string;
  repoFullName: string;
  prNumber: number;
  title: string;
  authorLogin: string | null;
  status: string;
  reviewedAt: string | null;
  updatedAt: string;
};

export type ReviewDetail = ReviewListItem & {
  headSha: string;
  baseBranch: string;
  reviewComment: string | null;
  reviewError: string | null;
};

/**
 * Dashboard counters for the signed-in user.
 *
 * Everything is scoped by `installationId`, because that — not `userId` — is what
 * `PullRequest` and `RepoSync` rows carry. No installation means no data yet.
 */
export async function getReviewStats(userId: string): Promise<ReviewStats> {
  const installationId = await getUserInstallationId(userId);

  if (!installationId) {
    return { reposSynced: 0, pullRequestsReviewed: 0, reviewedThisMonth: 0 };
  }

  const [reposSynced, pullRequestsReviewed, reviewedThisMonth] = await Promise.all([
    prisma.repoSync.count({ where: { installationId, status: "synced" } }),
    prisma.pullRequest.count({ where: { installationId, status: "reviewed" } }),
    prisma.pullRequest.count({
      where: {
        installationId,
        status: "reviewed",
        reviewedAt: { gte: startOfMonth(new Date()) },
      },
    }),
  ]);

  return { reposSynced, pullRequestsReviewed, reviewedThisMonth };
}

export async function getReviewList(userId: string): Promise<ReviewListItem[]> {
  const installationId = await getUserInstallationId(userId);

  if (!installationId) {
    return [];
  }

  // shortcut: newest 50 only, no pagination. Upgrade when a real account exceeds it.
  const rows = await prisma.pullRequest.findMany({
    where: { installationId },
    orderBy: { updatedAt: "desc" },
    take: LIST_LIMIT,
    select: {
      id: true,
      repoFullName: true,
      prNumber: true,
      title: true,
      authorLogin: true,
      status: true,
      reviewedAt: true,
      updatedAt: true,
    },
  });

  return rows.map((row) => ({
    ...row,
    reviewedAt: row.reviewedAt?.toISOString() ?? null,
    updatedAt: row.updatedAt.toISOString(),
  }));
}

/**
 * One review, or null when it does not exist *or* belongs to another account.
 *
 * The installation check is the authorization boundary: ids are guessable, so
 * without it any signed-in user could read anyone else's review by URL.
 */
export async function getReviewDetail(
  userId: string,
  pullRequestId: string
): Promise<ReviewDetail | null> {
  const installationId = await getUserInstallationId(userId);

  if (!installationId) {
    return null;
  }

  const row = await prisma.pullRequest.findFirst({
    where: { id: pullRequestId, installationId },
  });

  if (!row) {
    return null;
  }

  return {
    id: row.id,
    repoFullName: row.repoFullName,
    prNumber: row.prNumber,
    title: row.title,
    authorLogin: row.authorLogin,
    status: row.status,
    reviewedAt: row.reviewedAt?.toISOString() ?? null,
    updatedAt: row.updatedAt.toISOString(),
    headSha: row.headSha,
    baseBranch: row.baseBranch,
    reviewComment: row.reviewComment,
    reviewError: row.reviewError,
  };
}
