/**
 * Monthly AI review caps.
 *
 * Kept import-free so the server enforcement (`../server/usage.ts`, which pulls
 * in Prisma) and the plan copy (`@/features/settings/lib/plan-details`, which
 * reaches client components) read the same two numbers. One source of truth —
 * the plan page cannot promise a limit the webhook does not enforce.
 */

export const FREE_MONTHLY_LIMIT = 5;

/**
 * Pro is capped, not unlimited: every review is a paid model call, so an
 * uncapped tier is a promise with no budget behind it.
 */
export const PRO_MONTHLY_LIMIT = 100;
