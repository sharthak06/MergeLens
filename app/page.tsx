import Link from "next/link";
import type { Metadata } from "next";

import { Button } from "@/components/ui/button";
import { MergeLensLogo, MergeLensMark } from "@/components/brand/mergelens-logo";
import { GitHubIcon } from "@/features/auth/components/github-sign-in-form";
import { getProPlanPrice } from "@/features/billing/server/plan-price";
import { statusBadge } from "@/features/dashboard/lib/status-style";
import { PLAN_DETAILS } from "@/features/settings/lib/plan-details";

/*
 * The pricing section reads the live Razorpay plan, so this page can no longer
 * be fully prerendered. A price changes approximately never — one revalidation
 * a day keeps it a cached static page in practice.
 */
export const revalidate = 86400;

export const metadata: Metadata = {
  title: "MergeLens — pull request review that reads your repository",
  description:
    "MergeLens reviews every pull request with context retrieved from your whole repository, then posts the findings on the PR.",
};

/*
 * Page geometry. Every section shares one 12-column grid and one spacing
 * scale, so vertical edges continue down the page: column 1, column 7 and
 * column 12 are the only edges anything is allowed to sit on.
 *
 * Gutter gap-x-8 · row gap-y-12 · card p-5
 * In-block stacks: gap-6 (hero), gap-3 (button row), gap-2 (text pairs)
 *
 * Two section heights, not one: py-24 is the default, py-32 belongs to the
 * two sections that carry the page (the argument and the close). Sections
 * are separated by that space, not by a rule — the only border left is the
 * footer's, plus the one band that changes surface.
 */
const container = "mx-auto w-full max-w-6xl px-6";
const grid = "grid grid-cols-1 gap-x-8 gap-y-12 md:grid-cols-12";
const section = "py-24";
const sectionLg = "py-32";
/** Matches Button's own focus treatment, so the page has one focus ring. */
const focusable =
  "rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-ring/30";

/*
 * Headings run at weight 400 with the tracking pulled in, measured off the
 * reference site: 60px/-0.035em/1.06 for the display, 44px/-0.025em/1.1 for
 * section heads. The refinement is the regular weight plus the negative
 * tracking — a semibold heading at these sizes is what read as generated.
 */
const displayHead =
  "font-normal leading-[1.06] tracking-[-0.035em] [overflow-wrap:break-word]";
const sectionHead =
  "text-3xl font-normal leading-[1.1] tracking-tight [overflow-wrap:break-word] md:text-[2.75rem]";

const steps = [
  {
    title: "Connect your repository",
    body: "Install the GitHub App. MergeLens indexes the codebase once, so later reviews have something to retrieve from.",
  },
  {
    title: "Open a pull request",
    body: "A webhook queues the review as a background job, so nothing blocks on the model being slow or unavailable.",
  },
  {
    title: "Read the review",
    body: "Findings arrive as a comment on the pull request, each one pointing at the file and line it came from.",
  },
];

/*
 * The real pipeline. Every id below is the event name or a `step.run` id in
 * features/reviews/server/review-pr-function.ts — a page that claims an
 * architecture should be checkable against the code. The two status writes
 * (mark-processing, mark-reviewed) are left out as bookkeeping.
 */
const pipeline = [
  {
    id: "github/pr.received",
    body: "The webhook verifies GitHub's signature and emits one event. Nothing reviews inline.",
  },
  {
    id: "breakdown-code",
    body: "The pull request's files are fetched and split into embeddable chunks.",
  },
  {
    id: "save-vectors-to-pinecone",
    body: "The chunks are embedded into the repository's own namespace.",
  },
  {
    id: "wait-for-vectors-to-index",
    body: "The job sleeps ten seconds while the index settles — suspended, not holding a server open.",
  },
  {
    id: "search-repo-context",
    body: "The chunks nearest this change come back as the review's context.",
  },
  {
    id: "generate-ai-review",
    body: "The model reviews the diff against that context.",
  },
  {
    id: "post-pr-comment",
    body: "The review is posted back onto the pull request.",
  },
];

/*
 * The sample review — the one thing on the page that shows the product
 * rather than describing it, so it carries a real bug rather than a vague
 * one: `findFirst` returns null, and the added line dereferences it.
 *
 * The retrieved snippet comes from a file that is NOT in the diff. That is
 * the entire claim of the product, and prose was never going to carry it.
 */
const diffFile = "server/usage.ts";

const diffLines = [
  {
    n: 24,
    kind: "same",
    text: "export async function getQuota(repoId: string) {",
  },
  { n: null, kind: "del", text: "  const used = await countReviews(repoId);" },
  {
    n: 25,
    kind: "add",
    text: "  const installation = await prisma.installation.findFirst({",
  },
  { n: 26, kind: "add", text: "    where: { repoId }," },
  { n: 27, kind: "add", text: "  });" },
  {
    n: 28,
    kind: "add",
    text: "  const used = await countReviews(installation.id);",
  },
  { n: 29, kind: "same", text: "  return { used, limit: PLAN_LIMITS.free };" },
  { n: 30, kind: "same", text: "}" },
] as const;

/* Tints through the destructive and primary tokens, so the diff carries no
   literal colour of its own. */
const diffLineClass = {
  same: "",
  add: "bg-primary/10",
  del: "bg-destructive/10",
};
const diffMarker = { same: " ", add: "+", del: "-" };

const retrieved = {
  where: "server/review.ts:112",
  lines: [
    "const installation = await getInstallation(repo.id);",
    'if (!installation) return skip("installation removed");',
  ],
};

function ReviewPanel() {
  return (
    <div className="surface overflow-hidden rounded-xl border border-border">
      <div className="flex flex-wrap items-center gap-3 border-b border-border px-5 py-3">
        <MergeLensMark className="size-4" />
        <span className="min-w-0 text-sm font-medium">
          Track review usage per installation
        </span>
        <span className={statusBadge("success", "ml-auto")}>reviewed</span>
      </div>

      {/* The diff on the left, what MergeLens left on the line to the right.
          One panel divided by rules, never cards inside a card. */}
      <div className="grid divide-y divide-border md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:divide-x md:divide-y-0">
        <div className="flex min-w-0 flex-col gap-3 p-5">
          <code className="font-mono text-xs text-muted-foreground">
            {diffFile}
          </code>
          <ul className="flex min-w-0 flex-col font-mono text-xs leading-relaxed">
            {diffLines.map((line) => (
              <li
                key={`${line.kind}-${line.text}`}
                className={`grid grid-cols-[2.25rem_0.75rem_minmax(0,1fr)] ${diffLineClass[line.kind]}`}
              >
                <span className="pr-3 text-right text-muted-foreground/60 select-none">
                  {line.n ?? ""}
                </span>
                <span className="text-muted-foreground/60 select-none">
                  {diffMarker[line.kind]}
                </span>
                <code className="min-w-0 break-words whitespace-pre-wrap">
                  {line.text}
                </code>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex min-w-0 flex-col gap-4 p-5">
          <div className="flex flex-wrap items-center gap-2">
            <MergeLensMark className="size-4" />
            <span className="text-sm font-medium">MergeLens</span>
            <span className={statusBadge("danger", "ml-auto")}>issue</span>
          </div>

          <div className="flex min-w-0 flex-col gap-2">
            <code className="font-mono text-xs text-muted-foreground">
              {diffFile}:28
            </code>
            <p className="text-sm leading-relaxed text-foreground/90">
              <code className="font-mono text-xs">findFirst</code> returns null
              once an installation has been removed, so reading{" "}
              <code className="font-mono text-xs">installation.id</code> on this
              line throws instead of returning a quota.
            </p>
          </div>

          <div className="flex min-w-0 flex-col gap-2 border-t border-border/60 pt-4">
            <p className="text-xs text-muted-foreground">
              Retrieved from the repository — every other call site guards it.
            </p>
            <div className="flex min-w-0 flex-col gap-1.5 rounded-md bg-muted/40 p-3">
              <code className="font-mono text-xs text-muted-foreground">
                {retrieved.where}
              </code>
              {retrieved.lines.map((line) => (
                <code
                  key={line}
                  className="min-w-0 font-mono text-xs break-words whitespace-pre-wrap"
                >
                  {line}
                </code>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default async function HomePage() {
  const planPrice = await getProPlanPrice();

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/85 backdrop-blur">
        <div className={`${container} flex h-14 items-center justify-between`}>
          <Link href="/" className={focusable} aria-label="MergeLens home">
            <MergeLensLogo />
          </Link>

          <nav className="hidden items-center gap-8 text-sm text-muted-foreground md:flex">
            <a href="#how" className={`${focusable} hover:text-foreground`}>
              How it works
            </a>
            <a href="#stack" className={`${focusable} hover:text-foreground`}>
              Under the hood
            </a>
            <a href="#pricing" className={`${focusable} hover:text-foreground`}>
              Pricing
            </a>
          </nav>

          {/* Outline, not filled: the hero owns the one filled action above
              the fold, and two primaries on one screen is no hierarchy. */}
          <Button
            render={<Link href="/sign-in" />}
            nativeButton={false}
            variant="outline"
            size="lg"
          >
            Sign in
          </Button>
        </div>
      </header>

      <main className="flex-1">
        {/* The panel is the hero's picture, not a section of its own: the
            first screen shows the product instead of claiming things about
            it. The head is centred because the panel below spans all twelve
            columns — a head on 1–7 leaves a dead third above the panel's
            right edge, with nothing holding that corner. Centred, it sits on
            the panel's own axis. The measures stay capped so the text is
            readable rather than stretched to the container. */}
        <section className={`${container} ${grid} ${section}`}>
          <div className="col-span-full flex min-w-0 flex-col items-center gap-6 text-center">
            <h1
              className={`${displayHead} min-w-0 max-w-3xl text-5xl text-balance md:text-6xl`}
            >
              Code review that knows your codebase
            </h1>
            {/* The sharpest line the page had; it came off the section that
                used to restate what the panel below now shows. */}
            <p className="max-w-xl text-base text-muted-foreground md:text-lg">
              A diff shows what changed, not what depends on it — MergeLens
              reviews with the rest of the repository in hand.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Button
                render={<Link href="/sign-in" />}
                nativeButton={false}
                size="hero"
              >
                <GitHubIcon data-icon="inline-start" />
                Connect GitHub
              </Button>
              <Button
                render={<a href="#how" />}
                nativeButton={false}
                variant="outline"
                size="hero"
              >
                How it works
              </Button>
            </div>
          </div>

          <div className="col-span-full min-w-0">
            <ReviewPanel />
          </div>
        </section>

        {/* Three steps of four columns: edges at 1, 5, 9, 12. */}
        <section id="how">
          <div className={`${container} ${grid} ${section}`}>
            <h2 className={`${sectionHead} col-span-full max-w-xl`}>
              Three steps, then it runs on its own
            </h2>
            <ol className="col-span-full grid grid-cols-subgrid gap-y-12">
              {steps.map((step, index) => (
                <li
                  key={step.title}
                  className="flex min-w-0 flex-col gap-2 md:col-span-4"
                >
                  {/* Mono so the ordinal reads as a marker, not as body copy
                      it was previously indistinguishable from. */}
                  <span className="font-mono text-xs text-muted-foreground">
                    {index + 1}
                  </span>
                  <h3 className="text-base font-medium">{step.title}</h3>
                  <p className="text-base leading-relaxed text-muted-foreground">
                    {step.body}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* The architecture is the page's argument, so it takes the one band:
            a changed surface and the taller height give it the middle of the
            page. It also breaks the heading-over-content shape the other
            sections use — the head is a rail on 1–4 and the steps run down
            7–12, back on the hero's column-7 edge. */}
        <section id="stack" className="bg-card/30">
          <div className={`${container} ${grid} ${sectionLg}`}>
            <div className="flex min-w-0 flex-col gap-4 md:col-span-4">
              <h2 className={sectionHead}>Under the hood</h2>
              <p className="text-base leading-relaxed text-muted-foreground">
                A pull request runs one durable function. Every step below is
                named and retried on its own, so a failure resumes there
                instead of re-running the review from the start.
              </p>
            </div>
            {/* The spine is the left rule: the ids read down it in order, so
                the section is the pipeline rather than a glossary of it. It is
                a pseudo-element rather than a border because it is the thing
                that draws itself on the way in. */}
            <ol className="pipeline-spine relative flex min-w-0 flex-col gap-6 pl-6 before:absolute before:inset-y-0 before:left-0 before:w-px before:origin-top before:bg-border md:col-span-6 md:col-start-7">
              {pipeline.map((step) => (
                <li
                  key={step.id}
                  className="pipeline-step flex min-w-0 flex-col gap-1"
                >
                  <code className="min-w-0 font-mono text-sm break-words">
                    {step.id}
                  </code>
                  <p className="min-w-0 text-sm leading-relaxed text-muted-foreground">
                    {step.body}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Pricing. The amount is read from the Razorpay plan that actually
            bills the card, and the review counts come from the same constants
            the webhook enforces — so the page cannot quote a price checkout
            does not charge, or a limit the product does not honour.

            py-24, not py-32: the two carrying sections are #stack and the
            close. No borders and no card — the page's only borders stay the
            header's, the footer's and the panel's. No button either: the
            close immediately below owns the action. */}
        <section id="pricing">
          <div className={`${container} ${grid} ${section}`}>
            <h2 className={`${sectionHead} col-span-full max-w-xl`}>Pricing</h2>

            {(["free", "pro"] as const).map((tier) => (
              <div
                key={tier}
                className="col-span-full flex min-w-0 flex-col gap-4 md:col-span-6"
              >
                <h3 className="text-base font-medium">
                  {PLAN_DETAILS[tier].label}
                </h3>
                <p className="text-3xl font-normal tracking-tight tabular-nums">
                  {tier === "free" ? (
                    "Free"
                  ) : planPrice ? (
                    <>
                      {planPrice.display}
                      <span className="text-sm text-muted-foreground">
                        {" "}
                        / {planPrice.cycle}
                      </span>
                    </>
                  ) : (
                    <span className="text-sm text-muted-foreground">
                      Pricing is shown in the dashboard
                    </span>
                  )}
                </p>
                <ul className="flex flex-col gap-2 text-sm text-muted-foreground">
                  {PLAN_DETAILS[tier].features.map((feature) => (
                    <li key={feature}>{feature}</li>
                  ))}
                </ul>
              </div>
            ))}

            {planPrice?.testMode ? (
              <p className="col-span-full text-sm text-muted-foreground">
                Razorpay runs in test mode — checkout works end to end, and no
                real payment is taken.
              </p>
            ) : null}
          </div>
        </section>

        <section>
          <div className={`${container} ${grid} ${sectionLg}`}>
            <div className="col-span-full flex flex-col items-center gap-6 text-center">
              <h2 className={`${sectionHead} max-w-xl`}>
                Review your next pull request
              </h2>
              <Button
                render={<Link href="/sign-in" />}
                nativeButton={false}
                size="hero"
              >
                <GitHubIcon data-icon="inline-start" />
                Connect GitHub
              </Button>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border/60">
        <div
          className={`${container} flex flex-col gap-6 py-12 sm:flex-row sm:items-center sm:justify-between`}
        >
          <MergeLensLogo />
          <p className="text-sm text-muted-foreground">
            Pull request review, grounded in your repository.
          </p>
        </div>
      </footer>
    </div>
  );
}
