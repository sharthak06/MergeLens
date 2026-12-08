import {
  FREE_MONTHLY_LIMIT,
  PRO_MONTHLY_LIMIT,
} from "@/features/billing/lib/limits";
import type { SubscriptionPlan } from "@/features/dashboard/lib/types";

// The review counts are read from the same constants the webhook enforces, so
// this copy cannot promise a limit the product does not honour.
export const PLAN_DETAILS: Record<
  SubscriptionPlan,
  { label: string; features: string[] }
> = {
  free: {
    label: "Free",
    features: [
      `Up to ${FREE_MONTHLY_LIMIT} AI reviews per month`,
      "Public and private repositories",
      "Community support",
    ],
  },
  pro: {
    label: "Pro",
    features: [
      `Up to ${PRO_MONTHLY_LIMIT} AI reviews per month`,
      "Public and private repositories",
      "Priority support",
    ],
  },
};
