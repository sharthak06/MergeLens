import { getReviewStatusPresentation } from "./review-status.ts";

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg);
}

// Every status the pipeline can write must have its own tone, or the table lies.
const cases = [
  ["pending", "neutral"],
  ["processing", "warning"],
  ["reviewed", "success"],
  ["failed", "danger"],
  ["rate_limited", "info"],
] as const;

for (const [status, tone] of cases) {
  const result = getReviewStatusPresentation(status);
  assert(result.tone === tone, `${status} should be ${tone}, got ${result.tone}`);
  assert(result.label.length > 0, `${status} needs a label`);
}

// Distinct labels, so two different states never read the same in the UI.
const labels = cases.map(([status]) => getReviewStatusPresentation(status).label);
assert(new Set(labels).size === labels.length, "labels must be distinct: " + labels);

// An unknown value must degrade, not throw — the column is a string, not an enum.
const unknown = getReviewStatusPresentation("something_new");
assert(unknown.label === "Unknown", "unknown status should fall back: " + unknown.label);
assert(unknown.tone === "neutral", "unknown status should be neutral");

console.log("PASS — review status presentation covers all 5 statuses plus fallback");
