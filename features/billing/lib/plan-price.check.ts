import assert from "node:assert/strict";

import { formatPlanPrice } from "./plan-price.ts";

// Whole rupees: no trailing ".00", singular cycle noun.
const monthly = formatPlanPrice(49900, "INR", "monthly", 1);
assert.equal(monthly?.display, "₹499");
assert.equal(monthly?.cycle, "month");

// Paise are kept when the amount is not whole.
assert.equal(formatPlanPrice(49950, "INR", "monthly", 1)?.display, "₹499.50");

// interval > 1 pluralises: a 2-month cycle is "2 months", not "monthly".
assert.equal(formatPlanPrice(49900, "INR", "monthly", 2)?.cycle, "2 months");
assert.equal(formatPlanPrice(49900, "INR", "yearly", 1)?.cycle, "year");

// A zero-amount test plan is legitimate and must still format.
assert.equal(formatPlanPrice(0, "INR", "monthly", 1)?.display, "₹0");

// Garbage from the API returns null rather than "₹NaN" on a billing page.
assert.equal(formatPlanPrice(Number.NaN, "INR", "monthly", 1), null);
assert.equal(formatPlanPrice(-1, "INR", "monthly", 1), null);
assert.equal(formatPlanPrice(49900, "INR", "monthly", 0), null);
assert.equal(formatPlanPrice(49900, "INR", "fortnightly" as "monthly", 1), null);

console.log("PASS — plan price formats amounts, cycles and rejects bad input");
