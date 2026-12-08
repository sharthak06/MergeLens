import { getGithubApp } from "@/features/github/utils/github-app";
import { SKIPPED_FOLDERS } from "@/features/repo-sync/server/repo-sync";
import { PrFile } from "../types/review";

const FILES_PER_PAGE = 100;

/**
 * Files nobody reviews by hand. A single lockfile can be thousands of diff lines,
 * which would otherwise crowd real code out of the retrieved context.
 */
const SKIPPED_FILE_PATTERNS = [
    /(^|\/)(package-lock\.json|pnpm-lock\.yaml|yarn\.lock|bun\.lockb?|composer\.lock|Cargo\.lock|poetry\.lock|Gemfile\.lock|go\.sum)$/,
    /\.(min|generated|snap)\./,
    /(^|\/)__snapshots__\//,
];

function isReviewableFile(filePath: string) {
    if (SKIPPED_FOLDERS.some((folder) => filePath.includes(folder))) {
        return false;
    }

    return !SKIPPED_FILE_PATTERNS.some((pattern) => pattern.test(filePath));
}

export type PullRequestFiles = {
    files: PrFile[];
    /** Paths left out, so the posted review can say what it did not look at. */
    skippedPaths: string[];
};

export async function getPullRequestFiles(
    installationId: number,
    repoFullName: string,
    prNumber: number
): Promise<PullRequestFiles> {
    const app = getGithubApp();
    const octokit = await app.getInstallationOctokit(installationId)
    const [owner, repo] = repoFullName.split("/");

    const { data } = await octokit.request(
        "GET /repos/{owner}/{repo}/pulls/{pull_number}/files",
        { owner, repo, pull_number: prNumber, per_page: FILES_PER_PAGE }
    )

    const files: PrFile[] = [];
    const skippedPaths: string[] = [];

    for (const file of data) {
        // No patch means binary, or a file too large for GitHub to diff.
        if (!file.patch) {
            skippedPaths.push(file.filename);
            continue;
        }

        if (!isReviewableFile(file.filename)) {
            skippedPaths.push(file.filename);
            continue;
        }

        files.push({ filePath: file.filename, patch: file.patch });
    }

    return { files, skippedPaths };
}
