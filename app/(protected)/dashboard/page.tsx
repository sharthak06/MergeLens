import type { Metadata } from "next";
import Link from "next/link";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { requireAuth } from "@/features/auth/actions";
import { DashboardHeader } from "@/features/dashboard/components/dashboard-header";
import { DASHBOARD_ROUTES } from "@/features/dashboard/lib/routes";
import { getInstallationStatus } from "@/features/github/server/installation";
import { getReviewStats } from "@/features/reviews/server/get-reviews";

export const metadata: Metadata = {
  title: "Overview · Dashboard",
};

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    // `surface` raises the card the way the landing page's panel is raised;
    // shadcn's Card is flat on its own (LANDING-DESIGN.md § 3).
    <Card className="surface">
      <CardHeader>
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {label}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-3xl font-normal tabular-nums">{value}</p>
      </CardContent>
    </Card>
  );
}

export default async function DashboardOverviewPage() {
  const session = await requireAuth();
  const [installation, stats] = await Promise.all([
    getInstallationStatus(session.user.id),
    getReviewStats(session.user.id),
  ]);

  return (
    <>
      <DashboardHeader
        title="Overview"
        description="Review activity across the repositories MergeLens can see."
      />

      <div className="flex flex-1 flex-col gap-6 p-6">
        {!installation.connected ? (
          <p className="text-sm text-muted-foreground">
            No GitHub App installed yet, so there is nothing to show.{" "}
            <Link href={DASHBOARD_ROUTES.github} className="underline">
              Install it
            </Link>{" "}
            to start reviewing pull requests.
          </p>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatCard label="Repositories synced" value={stats.reposSynced} />
          <StatCard
            label="Pull requests reviewed"
            value={stats.pullRequestsReviewed}
          />
          <StatCard label="Reviewed this month" value={stats.reviewedThisMonth} />
        </div>

        <Link
          href={DASHBOARD_ROUTES.pullRequest}
          className="text-sm text-muted-foreground underline"
        >
          See all reviews
        </Link>
      </div>
    </>
  );
}
