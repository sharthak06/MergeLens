import { cn } from "@/lib/utils";

/**
 * The MergeLens mark: two branch nodes merging, framed by a lens ring.
 * Strokes inherit `currentColor`; the two nodes take the emerald accent.
 */
export function MergeLensMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={cn("size-6", className)}
    >
      <circle
        cx="12"
        cy="12"
        r="9.25"
        stroke="currentColor"
        strokeWidth="1.5"
        className="opacity-30"
      />
      <path
        d="M8.5 7.75v3.25a4 4 0 0 0 4 4h1"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="8.5" cy="6.25" r="1.75" className="fill-primary" />
      <circle cx="15.25" cy="15" r="1.75" className="fill-primary" />
    </svg>
  );
}

/** The mark beside the wordmark, for the nav, the footer and the sidebar. */
export function MergeLensLogo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <MergeLensMark className="size-5" />
      <span className="text-sm font-semibold tracking-tight">
        Merge<span className="text-primary">Lens</span>
      </span>
    </span>
  );
}
