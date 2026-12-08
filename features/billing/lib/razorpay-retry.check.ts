import assert from "node:assert/strict";

import { withRazorpayRetry } from "./razorpay-retry.ts";

function razorpayError(statusCode: number, description?: string) {
  return { statusCode, error: description ? { description } : undefined };
}

// A 5xx blip is retried and the eventual success is returned.
let calls = 0;
assert.equal(
  await withRazorpayRetry(async () => {
    calls += 1;
    if (calls < 3) throw razorpayError(503);
    return "ok";
  }),
  "ok"
);
assert.equal(calls, 3);

// A 4xx is the caller's fault: it fails once, keeping Razorpay's description.
calls = 0;
await assert.rejects(
  withRazorpayRetry(async () => {
    calls += 1;
    throw razorpayError(400, "plan_id is not a valid id");
  }),
  { message: "plan_id is not a valid id" }
);
assert.equal(calls, 1, "a 4xx must not be retried");

// A network error has no statusCode, so it is treated as transient.
calls = 0;
await assert.rejects(
  withRazorpayRetry(async () => {
    calls += 1;
    throw new Error("fetch failed");
  }),
  (thrown: unknown) =>
    thrown instanceof Error &&
    thrown.message === "Razorpay is unavailable right now. Please try again." &&
    thrown.cause instanceof Error
);
assert.equal(calls, 4, "transient errors get every attempt");

console.log("PASS — Razorpay retry covers blips, 4xx, network errors and cause");
