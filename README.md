# MergeLens — AI Pull Request Reviewer

A GitHub App that automatically reviews pull requests. Install it on a repository and every PR that is opened, updated, or reopened gets an AI-generated code review posted as a comment — grounded in both the diff *and* the surrounding codebase via retrieval-augmented generation.

Built as a full SaaS: GitHub OAuth sign-in, a repository dashboard, durable background job processing, usage-based rate limiting, and subscription billing.

---

## How it works

The interesting part of this project is the review pipeline. A GitHub webhook does not block on an LLM call — instead it validates, quota-checks, and hands off to a durable multi-step workflow.

```
GitHub PR opened/synchronized/reopened
            │
            ▼
  POST /api/github/webhook
            │  ├─ verify x-hub-signature-256 (HMAC)  →  401 if forged
            │  ├─ upsert PullRequest row
            │  └─ canUserReview()?  →  no: mark "rate_limited", stop
            ▼
  inngest.send("github/pr.received")
            │
            ▼
  ┌─────────────────────────────────────────────────────┐
  │  Inngest function: review-pull-request              │
  │  (each step is retried and resumable independently) │
  ├─────────────────────────────────────────────────────┤
  │  1. mark-processing                                 │
  │  2. breakdown-code      fetch PR files → chunk diff │
  │  3. save-vectors        upsert → PR namespace       │
  │  4. wait 10s            let Pinecone index          │
  │  5. search-repo-context retrieve from codebase ns   │
  │  6. generate-ai-review  LLM w/ retrieved context    │
  │  7. post-pr-comment     POST comment to GitHub      │
  │  8. mark-reviewed       persist review + timestamp   │
  └─────────────────────────────────────────────────────┘
```

### Two-namespace RAG

Reviews are grounded in two separate Pinecone namespaces:

| Namespace | Contents | Populated by |
|---|---|---|
| `owner--repo--pr-<n>` | Chunks of this PR's unified diff | The review pipeline, per PR |
| `owner--repo--codebase` | Chunks of the whole repository | On-demand "Sync" from the dashboard |

The per-PR namespace keeps one PR's diff from contaminating another's retrieval. The codebase namespace is optional but is what lets a review reason about code that *isn't* in the diff — the function only queries it when a completed `RepoSync` row exists for that repository.

Both use Pinecone's integrated embedding: the app upserts raw text records and Pinecone embeds them server-side, so there is no separate embedding call in application code.

### Codebase sync

`repo/sync.requested` triggers a second Inngest function that walks the repo's git tree recursively, keeps indexable source files (allow-listed extensions, under 100 KB, excluding `node_modules/`, `dist/`, `build/`, `.next/`, `generated/`, `vendor/`, capped at 200 files), splits them into 80-line chunks, and upserts in batches of 90. Re-syncing deletes the old namespace first so stale vectors don't linger.

### Billing and quota

Billing state is driven entirely server-side by signed Razorpay webhooks — the client never sets a plan. Free accounts get 5 reviews per month, counted as `PullRequest` rows with `status: "reviewed"` and `reviewedAt` in the current calendar month. Pro is unlimited. Over-quota PRs are recorded as `rate_limited` rather than silently dropped.

---

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router, React 19, Server Actions) |
| Language | TypeScript (strict) |
| Database | PostgreSQL + Prisma 7 (`prisma-client` generator, `@prisma/adapter-pg` driver adapter — no Rust query engine) |
| Auth | better-auth, GitHub OAuth, Prisma adapter |
| Repo access | Octokit GitHub App (JWT + per-installation tokens) |
| Background jobs | Inngest (durable multi-step functions) |
| Vector store | Pinecone (integrated embedding) |
| LLM | OpenRouter via the Vercel AI SDK (`ai` v6) |
| Billing | Razorpay subscriptions + webhooks |
| UI | Tailwind CSS v4, shadcn/ui on Base UI, Phosphor icons, TanStack Query |

---

## Getting started

### Prerequisites

- Node.js 20+
- Docker (for local Postgres) or any Postgres instance
- A tunnel such as [ngrok](https://ngrok.com) — GitHub and Razorpay must reach your machine to deliver webhooks
- Accounts: [GitHub App](https://github.com/settings/apps), [Pinecone](https://app.pinecone.io), [OpenRouter](https://openrouter.ai), and optionally [Razorpay](https://dashboard.razorpay.com)

### 1. Install and configure

```bash
npm install
cp .env.example .env     # then fill in every value
```

See [`.env.example`](./.env.example) for what each variable is and where to get it.

> **Note:** the GitHub App install URL contains a hardcoded app slug in
> `features/github/utils/github-app.ts`. Change it to your own app's slug.

### 2. Database

```bash
docker compose up -d          # Postgres on host port 5438
npx prisma migrate dev        # apply the 6 migrations
npx prisma generate           # REQUIRED — see note below
```

> **`prisma generate` is not automatic.** The client is emitted to
> `lib/generated/prisma`, which is gitignored and has no `postinstall` hook,
> so a fresh clone will fail to type-check or build until you run it.

### 3. Expose your local server

```bash
ngrok http 3000
```

Add your tunnel host to `allowedDevOrigins` in `next.config.ts`, then point your
GitHub App's **Webhook URL** at `https://<tunnel>/api/github/webhook` and its
**Setup URL** at `https://<tunnel>/api/github/callback`.

### 4. Run

Three processes, in separate terminals:

```bash
npm run dev                   # Next.js          → http://localhost:3000
npx inngest-cli@latest dev    # Inngest dev server → http://localhost:8288
ngrok http 3000               # webhook tunnel
```

Then: sign in with GitHub → **GitHub App** → Install → **Repositories** → optionally **Sync** a repo's codebase → open a PR on it and watch the review appear.

---

## Project structure

Organised by feature rather than by technical layer. Each feature owns its
server logic, actions, components, and types.

```
app/
  (auth)/sign-in/              public sign-in route group
  (protected)/dashboard/       requireAuth() route group
    github/  repos/  settings/
  api/
    auth/[...all]/             better-auth handler
    github/callback/           GitHub App installation callback
    github/webhook/            PR events (HMAC verified)
    github/repos/              paginated installation repositories
    razorpay/webhook/          subscription lifecycle (HMAC verified)
    inngest/                   serves the background functions
features/
  auth/        sign-in actions, session helpers, route guards
  github/      App client, installation linking, repo listing, webhook handler
  reviews/     the review pipeline: pr-files, chunking, vectors, prompt, comment
  repo-sync/   whole-codebase indexing into Pinecone
  billing/     Razorpay subscriptions, plan state, monthly usage metering
  dashboard/   shell, sidebar, repo table, settings UI
  ai/          OpenRouter provider
  pinecone/    index client
  inngest/     Inngest client
lib/
  auth.ts  auth-client.ts  db.ts  billing.ts  utils.ts
prisma/
  schema.prisma  migrations/
proxy.ts                       Next.js 16's renamed middleware
```

### Notes on Next.js 16

This project targets Next.js 16, where several conventions differ from earlier
versions — worth knowing before editing:

- **`middleware.ts` is now `proxy.ts`**, exporting a `proxy(request)` function.
- **`searchParams` and `headers()` are async** and must be awaited.
- shadcn components are the **Base UI** generation: composition uses
  `render={<Link/>}` rather than `asChild`.

---

## Security notes

- **Both webhook endpoints verify HMAC signatures before parsing.** The raw
  request body is read as text first, because re-serialising parsed JSON would
  change the bytes and break signature verification. Comparison uses
  `timingSafeEqual`.
- **Plan upgrades are never client-driven.** The checkout handler only shows a
  toast; the actual plan change happens when Razorpay's signed
  `subscription.activated` webhook arrives.
- Protected routes are guarded in three layers: `proxy.ts`, the route-group
  layout, and each page's own `requireAuth()`.

---

## Highlights

- **End-to-end PR review pipeline** — from webhook to posted review comment, fully automated.
- **Retrieval-augmented reviews** over two isolated Pinecone namespaces (per-PR diff + whole-codebase context).
- **Durable, resumable background processing** with Inngest — each step retries independently, so a failure mid-review never loses work or double-posts.
- **HMAC-verified webhooks** (GitHub and Razorpay) with timing-safe comparison, parsing only after verification.
- **Server-driven subscription billing** and monthly usage metering — plan state is never trusted from the client.
- **Modern stack** — Next.js 16, React 19, Prisma 7 with driver adapters, better-auth, TypeScript strict mode.

## Roadmap

- In-app review history and a per-pull-request detail view
- Line-anchored review comments (via the GitHub Reviews API) that update in place on re-review
- Configurable review model and per-repository review rules

---

## License

MIT

