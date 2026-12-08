import { cache } from "react";

import { getRazorpay } from "@/features/billing/lib/razorpay";
import { withRazorpayRetry } from "@/features/billing/lib/razorpay-retry";
import { formatPlanPrice, type PlanPrice } from "@/features/billing/lib/plan-price";

/** Razorpay test keys are prefixed `rzp_test`; live ones `rzp_live`. */
export function isRazorpayTestMode() {
  return process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.startsWith("rzp_test") ?? false;
}

/**
 * The last price read successfully, per server process.
 *
 * Razorpay's test API is flaky enough that retries alone still blank the
 * billing page now and then. A success always overwrites this, so the worst
 * case is the previous price rather than no price at all.
 */
let lastGoodPrice: PlanPrice | null = null;

/**
 * The Pro price, read from the Razorpay plan that actually bills the card.
 *
 * Deliberately not stored in this codebase: a hardcoded price can drift out of
 * sync with what Razorpay charges, and on a billing page that is the worst kind
 * of bug to have.
 *
 * shortcut: cached per request only (React `cache`), so each Settings render
 * costs one Razorpay call. Move to a cross-request cache if this ever lands on
 * a high-traffic page.
 *
 * @returns The formatted price, or null when it has never been read — callers
 * render without a price rather than failing, so a Razorpay outage cannot take
 * down the Settings page.
 */
export const getProPlanPrice = cache(async (): Promise<PlanPrice | null> => {
  const planId = process.env.RAZORPAY_PLAN_ID;
  if (!planId) {
    return null;
  }

  const plan = await withRazorpayRetry(() =>
    getRazorpay().plans.fetch(planId)
  ).catch(() => null);

  if (!plan) {
    return lastGoodPrice;
  }

  const formatted = formatPlanPrice(
    Number(plan.item.amount),
    plan.item.currency,
    plan.period,
    plan.interval
  );

  if (!formatted) {
    return lastGoodPrice;
  }

  lastGoodPrice = { ...formatted, testMode: isRazorpayTestMode() };
  return lastGoodPrice;
});
