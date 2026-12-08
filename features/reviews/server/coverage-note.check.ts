import { buildCoverageNote } from "./coverage-note.ts";

function assert(cond: boolean, msg: string) {
  if (!cond) throw new Error(msg);
}

// Nothing withheld -> no note at all, so a clean review stays clean.
assert(buildCoverageNote(5, 5, []) === "", "full coverage should add nothing");

// Truncated only.
const truncated = buildCoverageNote(60, 40, []);
assert(truncated.includes("40 of 60 diff sections"), "should report the ratio: " + truncated);
assert(!truncated.includes("skipped"), "should not mention skips");

// Skipped only.
const skipped = buildCoverageNote(3, 3, ["package-lock.json"]);
assert(skipped.includes("`package-lock.json`"), "should name the skipped file: " + skipped);
assert(!skipped.includes("diff sections"), "should not claim truncation");

// More than five skips collapses the tail.
const many = buildCoverageNote(3, 3, ["a", "b", "c", "d", "e", "f", "g"]);
assert(many.includes("and 2 more"), "should collapse the tail: " + many);

// Both at once, joined.
const both = buildCoverageNote(60, 40, ["yarn.lock"]);
assert(both.includes(";"), "both notes should be joined: " + both);
assert(both.startsWith("\n\n---\n\n_MergeLens:"), "should be a markdown footer: " + both);

console.log("PASS — buildCoverageNote covers all four branches");
