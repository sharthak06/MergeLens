import { buildReviewEventId, isDuplicateDelivery } from "./delivery-dedupe.ts";

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg);
}

const sha = "abc123";

// A pull request we have never seen is never a duplicate.
assert(!isDuplicateDelivery(null, sha), "unknown PR should not be a duplicate");

// A new push is new work, whatever state the previous review ended in.
for (const status of ["pending", "processing", "reviewed", "failed", "rate_limited"]) {
  assert(
    !isDuplicateDelivery({ headSha: "older", status }, sha),
    `a different SHA is new work (status ${status})`
  );
}

// The same commit arriving again while work is queued, running or done: drop it.
for (const status of ["pending", "processing", "reviewed"]) {
  assert(
    isDuplicateDelivery({ headSha: sha, status }, sha),
    `same SHA with status ${status} should be dropped`
  );
}

// ...but a redelivery is the only retry path for these two, so let them through.
for (const status of ["failed", "rate_limited"]) {
  assert(
    !isDuplicateDelivery({ headSha: sha, status }, sha),
    `same SHA with status ${status} must be allowed to retry`
  );
}

// An unrecognised status is treated as "not yet handled" rather than dropped,
// so a stuck row can never become permanently unreviewable.
assert(
  !isDuplicateDelivery({ headSha: sha, status: "something_new" }, sha),
  "unknown status should not be dropped"
);

// The idempotency key must change with the commit, or a new push would be ignored.
assert(
  buildReviewEventId("pr1", "aaa") !== buildReviewEventId("pr1", "bbb"),
  "event id must depend on the SHA"
);
assert(
  buildReviewEventId("pr1", "aaa") !== buildReviewEventId("pr2", "aaa"),
  "event id must depend on the pull request"
);
assert(
  buildReviewEventId("pr1", "aaa") === buildReviewEventId("pr1", "aaa"),
  "event id must be stable for the same input"
);

console.log("PASS — delivery dedupe handles redeliveries, new pushes and retries");
