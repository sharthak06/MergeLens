import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

/**
 * Prose styles for the review, built from tokens only (LANDING-DESIGN.md
 * rule 1) and at weight 400 to match the rest of the app's headings.
 *
 * Every entry takes only `children` on purpose: react-markdown passes a `node`
 * prop to mapped components, and spreading that onto a DOM element makes React
 * complain about an unknown attribute.
 */
const components: Components = {
  h1: ({ children }) => (
    <h2 className="mt-6 text-base font-normal tracking-tight first:mt-0">
      {children}
    </h2>
  ),
  h2: ({ children }) => (
    <h2 className="mt-6 text-base font-normal tracking-tight first:mt-0">
      {children}
    </h2>
  ),
  h3: ({ children }) => (
    <h3 className="mt-5 text-sm font-medium first:mt-0">{children}</h3>
  ),
  h4: ({ children }) => (
    <h4 className="mt-5 text-sm font-medium first:mt-0">{children}</h4>
  ),
  p: ({ children }) => (
    <p className="mt-3 text-sm leading-relaxed text-muted-foreground first:mt-0">
      {children}
    </p>
  ),
  strong: ({ children }) => (
    <strong className="font-medium text-foreground">{children}</strong>
  ),
  ul: ({ children }) => (
    <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted-foreground first:mt-0">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-muted-foreground first:mt-0">
      {children}
    </ol>
  ),
  li: ({ children }) => <li className="leading-relaxed">{children}</li>,
  blockquote: ({ children }) => (
    <blockquote className="mt-3 border-l-2 border-border pl-3">
      {children}
    </blockquote>
  ),
  hr: () => <hr className="my-5 border-border" />,
  // Inline code. Inside a fence the `pre` below strips these back off, which
  // is how both cases are covered without inspecting the node.
  code: ({ children }) => (
    <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs">
      {children}
    </code>
  ),
  pre: ({ children }) => (
    <pre className="mt-3 overflow-x-auto rounded-md border border-border bg-muted/40 p-3 font-mono text-xs [&>code]:bg-transparent [&>code]:p-0">
      {children}
    </pre>
  ),
  // The review can cite GitHub URLs. `href` is already filtered by
  // react-markdown's defaultUrlTransform, which drops javascript: and other
  // dangerous protocols.
  a: ({ href, children }) => (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="rounded-sm underline outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
    >
      {children}
    </a>
  ),
  table: ({ children }) => <Table className="mt-3">{children}</Table>,
  thead: ({ children }) => <TableHeader>{children}</TableHeader>,
  tbody: ({ children }) => <TableBody>{children}</TableBody>,
  tr: ({ children }) => <TableRow>{children}</TableRow>,
  th: ({ children }) => <TableHead>{children}</TableHead>,
  td: ({ children }) => <TableCell>{children}</TableCell>,
};

/**
 * Renders the model-generated review markdown.
 *
 * Raw HTML is deliberately NOT enabled. react-markdown ignores embedded HTML
 * unless `rehype-raw` is added to the pipeline, and this markdown comes out of
 * an LLM reading a third party's pull request — treating it as trusted markup
 * would be an injection hole. Do not add `rehype-raw` here.
 */
export function ReviewMarkdown({ children }: { children: string }) {
  return (
    <div className="surface rounded-xl border border-border p-5">
      <Markdown remarkPlugins={[remarkGfm]} components={components}>
        {children}
      </Markdown>
    </div>
  );
}
