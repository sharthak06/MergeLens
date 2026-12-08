import { startOfMonth } from "date-fns";

import {
  FREE_MONTHLY_LIMIT,
  PRO_MONTHLY_LIMIT,
} from "@/features/billing/lib/limits";
import { getUserInstallationId } from "@/features/github/server/installation";
import { getUserSubscription } from "@/features/billing/server/subscription";
import type { UserSubscription } from "@/features/dashboard/lib/types";
import { prisma } from "@/lib/db";

export type UsageSummary = {
  used: number;
  limit: number;
};

/**
 * The review cap for a subscription. Pro only earns its higher cap while the
 * subscription is actually active; a canceled or pending one falls back to
 * free, which is what `getUserSubscription` already encodes in plan/status.
 */
function monthlyLimit(subscription: UserSubscription): number {
  return subscription.plan === "pro" && subscription.status === "active"
    ? PRO_MONTHLY_LIMIT
    : FREE_MONTHLY_LIMIT;
}

export async function getReviewsThisMonth(userId: string): Promise<number> {
  const installationId = await getUserInstallationId(userId);

  if (!installationId) {
    return 0;
  }

  return prisma.pullRequest.count({
    where: {
      installationId,
      status: "reviewed",
      reviewedAt: { gte: startOfMonth(new Date()) },
    },
  });
}

export async function canUserReview(userId: string): Promise<boolean> {
  const subscription = await getUserSubscription(userId);
  const used = await getReviewsThisMonth(userId);

  return used < monthlyLimit(subscription);
}

export async function getUsageSummary(userId: string): Promise<UsageSummary> {
  const subscription = await getUserSubscription(userId);
  const used = await getReviewsThisMonth(userId);

  return { used, limit: monthlyLimit(subscription) };
}
