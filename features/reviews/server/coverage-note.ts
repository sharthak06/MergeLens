/** Ceiling on retrieved diff chunks, so a huge PR cannot overflow the model's context. */
export const MAX_PR_CONTEXT_CHUNKS = 40;

const SKIPPED_PATHS_SHOWN = 5;

/** Tells the reader what the review did not cover, rather than implying it saw everything. */
export function buildCoverageNote(
  totalChunks: number,
  requestedChunks: number,
  skippedPaths: string[]
) {
  const notes: string[] = [];

  if (requestedChunks < totalChunks) {
    notes.push(
      `this pull request was too large to review in full — ${requestedChunks} of ${totalChunks} diff sections were examined`
    );
  }

  if (skippedPaths.length > 0) {
    const shown = skippedPaths.slice(0, SKIPPED_PATHS_SHOWN).join("`, `");
    const rest = skippedPaths.length - SKIPPED_PATHS_SHOWN;
    const suffix = rest > 0 ? ` and ${rest} more` : "";
    notes.push(`skipped \`${shown}\`${suffix} (lockfiles, generated or binary files)`);
  }

  if (notes.length === 0) {
    return "";
  }

  return `\n\n---\n\n_MergeLens: ${notes.join("; ")}._`;
}
