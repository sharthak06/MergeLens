/**
 * Statuses that mean work for this exact commit is already queued, running, or
 * finished. `failed` and `rate_limited` are deliberately absent: redelivering a
 * webhook is the only way to retry those, so they must be allowed through.
 */
const WORK_ALREADY_HANDLED = ["pending", "processing", "reviewed"];

export type StoredDelivery = {
  headSha: string;
  status: string;
};

/**
 * Whether an incoming pull_request webhook is a duplicate of work already done.
 *
 * GitHub resends a webhook when the response is slow, and `synchronize` fires on
 * every push — so the same commit can arrive several times. A different SHA is
 * always new work.
 */
export function isDuplicateDelivery(
  stored: StoredDelivery | null,
  incomingHeadSha: string
) {
  if (!stored) {
    return false;
  }

  if (stored.headSha !== incomingHeadSha) {
    return false;
  }

  return WORK_ALREADY_HANDLED.includes(stored.status);
}

/** Idempotency key for the queue, so a retry cannot start a second review run. */
export function buildReviewEventId(pullRequestId: string, headSha: string) {
  return `pr-review-${pullRequestId}-${headSha}`;
}
