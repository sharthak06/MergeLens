import { Skeleton } from "@/components/ui/skeleton";
import { DashboardHeader } from "@/features/dashboard/components/dashboard-header";

/**
 * Streamed while `getReviewDetail` runs. The real title is the PR title, which
 * is not known until the query returns, so the header carries a placeholder.
 */
export default function Loading() {
  return (
    <>
      <DashboardHeader title="Loading pull request…" />

      <div className="flex flex-1 flex-col gap-6 p-6">
        <div className="flex flex-wrap items-center gap-3">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-5 w-20" />
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    </>
  );
}
