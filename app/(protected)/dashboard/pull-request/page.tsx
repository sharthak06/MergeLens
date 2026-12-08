import type { Metadata } from "next";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { requireAuth } from "@/features/auth/actions";
import { DashboardHeader } from "@/features/dashboard/components/dashboard-header";
import { DASHBOARD_ROUTES } from "@/features/dashboard/lib/routes";
import { statusBadge } from "@/features/dashboard/lib/status-style";
import { getReviewStatusPresentation } from "@/features/reviews/lib/review-status";
import { getReviewList } from "@/features/reviews/server/get-reviews";

export const metadata: Metadata = {
  title: "Pull requests · Dashboard",
};

export default async function DashboardPullRequestsPage() {
  const session = await requireAuth();
  const reviews = await getReviewList(session.user.id);

  const failed = reviews.filter((review) => review.status === "failed").length;
  const noun = reviews.length === 1 ? "pull request" : "pull requests";
  const summary =
    failed > 0
      ? `${reviews.length} ${noun} · ${failed} failed`
      : `${reviews.length} ${noun}`;

  const header = (
    <DashboardHeader
      title="Pull requests"
      description={
        reviews.length > 0
          ? summary
          : "Every pull request MergeLens has picked up, newest first."
      }
    />
  );

  if (reviews.length === 0) {
    return (
      <>
        {header}
        <div className="flex flex-1 flex-col items-center justify-center gap-2 p-6">
          <p className="text-sm text-muted-foreground">
            No pull requests yet.
          </p>
          <p className="text-xs text-muted-foreground">
            Open a pull request on a repository the GitHub App can see, and the
            review will show up here.
          </p>
        </div>
      </>
    );
  }

  return (
    <>
      {header}
      <div className="flex-1 p-6">
        {/* Below md each row stacks into a block instead of scrolling
            sideways; the header goes, so the author cell labels itself. */}
        <Table className="max-md:block">
          <TableHeader className="max-md:hidden">
            <TableRow>
              <TableHead>Repository</TableHead>
              <TableHead>Pull request</TableHead>
              <TableHead>Author</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Last activity</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody className="max-md:block">
            {reviews.map((review) => {
              const { tone, label } = getReviewStatusPresentation(review.status);

              return (
                // The link's `after` pseudo-element covers the whole row, so
                // the row is clickable without an onClick — this page stays a
                // server component and keyboard focus still lands on the link.
                <TableRow
                  key={review.id}
                  className="relative max-md:flex max-md:flex-col max-md:items-start max-md:gap-1 max-md:py-3"
                >
                  <TableCell className="text-muted-foreground max-md:p-0 max-md:whitespace-normal">
                    {review.repoFullName}
                  </TableCell>
                  <TableCell className="max-md:order-first max-md:p-0 max-md:whitespace-normal">
                    <Link
                      href={`${DASHBOARD_ROUTES.pullRequest}/${review.id}`}
                      className="rounded-sm underline outline-none [overflow-wrap:anywhere] after:absolute after:inset-0 focus-visible:ring-2 focus-visible:ring-ring/30"
                    >
                      #{review.prNumber} {review.title}
                    </Link>
                  </TableCell>
                  <TableCell className="text-muted-foreground max-md:p-0 max-md:whitespace-normal">
                    <span className="md:hidden">by </span>
                    {review.authorLogin ?? "unknown"}
                  </TableCell>
                  <TableCell className="max-md:p-0">
                    <span className={statusBadge(tone)}>{label}</span>
                  </TableCell>
                  <TableCell className="text-muted-foreground max-md:p-0 max-md:whitespace-normal">
                    {formatDistanceToNow(new Date(review.updatedAt), {
                      addSuffix: true,
                    })}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
