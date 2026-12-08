import Link from "next/link";
import { notFound } from "next/navigation";
import { format } from "date-fns";

import { requireAuth } from "@/features/auth/actions";
import { DashboardHeader } from "@/features/dashboard/components/dashboard-header";
import { DASHBOARD_ROUTES } from "@/features/dashboard/lib/routes";
import { statusBadge } from "@/features/dashboard/lib/status-style";
import { ReviewMarkdown } from "@/features/reviews/components/review-markdown";
import { getReviewStatusPresentation } from "@/features/reviews/lib/review-status";
import { getReviewDetail } from "@/features/reviews/server/get-reviews";

export default async function DashboardPullRequestPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await requireAuth();
  const review = await getReviewDetail(session.user.id, id);

  // Covers both "no such row" and "belongs to another account" — the 404 is the
  // same either way, so an id cannot be probed for existence.
  if (!review) {
    notFound();
  }

  const { tone, label } = getReviewStatusPresentation(review.status);

  return (
    <>
      <DashboardHeader
        title={`#${review.prNumber} ${review.title}`}
        description={review.repoFullName}
      />

      <div className="flex flex-1 flex-col gap-6 p-6">
        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
          <span className={statusBadge(tone)}>{label}</span>
          <span>by {review.authorLogin ?? "unknown"}</span>
          <span>into {review.baseBranch}</span>
          <span className="font-mono">{review.headSha.slice(0, 7)}</span>
          {review.reviewedAt ? (
            <span>reviewed {format(new Date(review.reviewedAt), "d MMM yyyy, HH:mm")}</span>
          ) : null}
          <a
            href={`https://github.com/${review.repoFullName}/pull/${review.prNumber}`}
            target="_blank"
            rel="noopener noreferrer"
            className="ml-auto underline"
          >
            View on GitHub
          </a>
          <Link href={DASHBOARD_ROUTES.pullRequest} className="underline">
            Back to all pull requests
          </Link>
        </div>

        {review.reviewError ? (
          <div className="rounded-md border border-destructive/40 bg-destructive/10 p-4">
            <p className="text-sm font-medium">This review did not finish</p>
            <p className="mt-1 font-mono text-xs break-words text-muted-foreground">
              {review.reviewError}
            </p>
          </div>
        ) : null}

        {review.reviewComment ? (
          <ReviewMarkdown>{review.reviewComment}</ReviewMarkdown>
        ) : (
          <p className="text-sm text-muted-foreground">
            No review has been saved for this pull request yet.
          </p>
        )}
      </div>
    </>
  );
}
