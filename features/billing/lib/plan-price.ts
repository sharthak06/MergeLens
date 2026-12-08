/**
 * Pure formatting for a Razorpay plan's price.
 *
 * Kept free of imports so it can be checked with bare `node` — see
 * `plan-price.check.ts`. The network call lives in `../server/plan-price.ts`.
 */

export type PlanPeriod = "daily" | "weekly" | "monthly" | "yearly";

export type PlanPrice = {
  /** Already formatted for display, e.g. "₹499". */
  display: string;
  /** Billing cycle in words, e.g. "month" or "2 months". */
  cycle: string;
  /** True when the Razorpay key is a test key. */
  testMode: boolean;
};

const PERIOD_NOUN: Record<PlanPeriod, string> = {
  daily: "day",
  weekly: "week",
  monthly: "month",
  yearly: "year",
};

/**
 * Formats a Razorpay plan amount and billing cycle for display.
 *
 * @param amountSubunits - Amount in the currency subunit (paise for INR).
 * @returns Formatted parts, or null when the input is not a usable price —
 * callers then render without a price instead of printing "₹NaN".
 */
export function formatPlanPrice(
  amountSubunits: number,
  currency: string,
  period: PlanPeriod,
  interval: number
): Omit<PlanPrice, "testMode"> | null {
  if (!Number.isFinite(amountSubunits) || amountSubunits < 0) {
    return null;
  }

  const noun = PERIOD_NOUN[period];
  if (!noun || !Number.isInteger(interval) || interval < 1) {
    return null;
  }

  return {
    display: new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
      // Whole amounts read better without ".00"; keep paise when they exist.
      maximumFractionDigits: amountSubunits % 100 === 0 ? 0 : 2,
    }).format(amountSubunits / 100),
    cycle: interval === 1 ? noun : `${interval} ${noun}s`,
  };
}
