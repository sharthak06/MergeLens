/** The Razorpay SDK rejects with this shape, not with an `Error`. */
type RazorpayError = { statusCode?: number; error?: { description?: string } };

const MAX_ATTEMPTS = 4;

/**
 * Runs a Razorpay call, retrying transient failures.
 *
 * Razorpay's test API answers a large share of calls with a 502/503 from its
 * nginx layer, so a single unretried call fails much of the time. Only 5xx and
 * network errors are retried — a real 4xx (bad plan, bad key) fails on the
 * first attempt and keeps its description.
 *
 * Always rejects with a real `Error`, because the SDK's plain rejection object
 * serialises as `{"statusCode":...}` once it crosses a server action, which is
 * what the user sees in the toast.
 *
 * shortcut: a retried POST could duplicate a write if a 502 hid a success; add
 * an idempotency key if this ever handles live money.
 */
export async function withRazorpayRetry<T>(call: () => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await call();
    } catch (error) {
      const { statusCode, error: detail } = (error ?? {}) as RazorpayError;
      const permanent = typeof statusCode === "number" && statusCode < 500;

      if (permanent || attempt === MAX_ATTEMPTS) {
        throw new Error(
          detail?.description ??
            "Razorpay is unavailable right now. Please try again.",
          { cause: error }
        );
      }

      await new Promise((resolve) => setTimeout(resolve, 300 * attempt));
    }
  }
}
