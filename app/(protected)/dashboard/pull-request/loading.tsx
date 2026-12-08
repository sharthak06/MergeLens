import { Skeleton } from "@/components/ui/skeleton";
import { DashboardHeader } from "@/features/dashboard/components/dashboard-header";

/**
 * Streamed while `getReviewList` runs, so the shell and sidebar stay
 * interactive instead of the route blocking on a database round-trip.
 */
export default function Loading() {
  return (
    <>
      <DashboardHeader
        title="Pull requests"
        description="Every pull request MergeLens has picked up, newest first."
      />

      <div className="flex flex-1 flex-col gap-3 p-6">
        {/* shortcut: fixed row count, not the real one — it is unknown until the
            query returns. Fine while the list is capped at 50. */}
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-10 w-full" />
        ))}
      </div>
    </>
  );
}
