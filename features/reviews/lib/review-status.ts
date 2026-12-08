// Type-only: keeps this module runtime-dependency-free so review-status.check.ts can run under node.
import type { statusBadgeClass } from "@/features/dashboard/lib/status-style";

/** Every status a `PullRequest` row can hold. Mirrors the comment in schema.prisma. */
export type ReviewStatus =
  | "pending"
  | "processing"
  | "reviewed"
  | "failed"
  | "rate_limited";

type Tone = keyof typeof statusBadgeClass;

const STATUS_PRESENTATION: Record<ReviewStatus, { tone: Tone; label: string }> = {
  pending: { tone: "neutral", label: "Queued" },
  processing: { tone: "warning", label: "Reviewing" },
  reviewed: { tone: "success", label: "Reviewed" },
  failed: { tone: "danger", label: "Failed" },
  rate_limited: { tone: "info", label: "Limit reached" },
};

const UNKNOWN_PRESENTATION = { tone: "neutral" as Tone, label: "Unknown" };

/**
 * Turns a stored status string into a badge tone and a human label.
 *
 * Takes a plain `string` because the column is a string, not an enum — an older
 * row or a future status must render as "Unknown" rather than crash the page.
 */
export function getReviewStatusPresentation(status: string) {
  return STATUS_PRESENTATION[status as ReviewStatus] ?? UNKNOWN_PRESENTATION;
}
