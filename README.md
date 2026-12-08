# MergeLens

An AI pull request reviewer that runs as a GitHub App. Open or update a pull request on an installed repository and MergeLens posts a written review as a comment, then keeps it in a dashboard.

## Features

- **Automatic reviews** when a pull request is opened, reopened or gets new commits.
- **Repository context**: sync a repository from the dashboard and reviews can draw on related code outside the diff.
- **Coverage notes**: the comment lists skipped files such as lockfiles, and says when the diff was cut to fit.
- **Review history**: every pull request with its status, and the saved review.
- **Duplicate protection**: the same commit delivered twice is not queued twice.
- **Plans**: 5 reviewed pull requests a month on Free, 100 on Pro (Razorpay subscription).

## How it works

```mermaid
flowchart LR
    PR[Pull request on GitHub] -->|signed webhook| WH[Webhook route]
    WH -->|verify, de-duplicate, check quota| Q[Inngest queue]
    Q --> J[Review job]
    J -->|fetch diff, chunk| V[(Pinecone)]
    S[Repo sync job] -->|index codebase| V
    V -->|diff and related code| LLM[LLM via OpenRouter]
    LLM --> C[Comment on the PR]
    LLM --> DB[(PostgreSQL)]
    DB --> UI[Dashboard]
```

The webhook only checks the request and queues work, so GitHub gets an answer without waiting for the model. The review runs as a multi-step background job: if one step fails, it is retried without repeating the steps that already finished.

Pinecone holds two kinds of data, kept in separate namespaces: the diff of each pull request, and the indexed codebase of each synced repository.

## Tech stack

| Area | Choice |
|---|---|
| App | Next.js 16 (App Router), React 19, TypeScript |
| UI | Tailwind CSS 4, shadcn/ui on Base UI, TanStack Query |
| Database | PostgreSQL, Prisma 7 |
| Auth | better-auth with GitHub sign-in |
| GitHub | Octokit, as a GitHub App |
| Background jobs | Inngest |
| Vector search | Pinecone with integrated embedding |
| AI | OpenRouter (free model router) through the Vercel AI SDK |
| Payments | Razorpay subscriptions |

## Getting started

### You need

- Node.js 22.18 or newer
- Docker, or any PostgreSQL database
- [ngrok](https://ngrok.com) or another tunnel, so GitHub can reach your machine
- Accounts on [GitHub](https://github.com/settings/apps), [Pinecone](https://app.pinecone.io) and [OpenRouter](https://openrouter.ai); [Razorpay](https://dashboard.razorpay.com) only for paid plans

### 1. Install

```bash
git clone https://github.com/sharthak06/MergeLens.git
cd MergeLens
npm install              # also generates the Prisma client
cp .env.example .env
```

[`.env.example`](./.env.example) explains each variable.

### 2. Create a GitHub App

| Setting | Value |
|---|---|
| Redirect URI (callback URL) | `http://localhost:3000/api/auth/callback/github` |
| Setup URL | `http://localhost:3000/api/github/callback` |
| Webhook URL | `https://<your-tunnel>/api/github/webhook` |
| Repository permissions | Contents: read. Metadata: read. Pull requests: read and write. Issues: read and write |
| Events | Pull request |

Put the app's ID, slug, private key, webhook secret and OAuth client ID and secret in `.env`. Set `DEV_TUNNEL_HOST` to your tunnel's host name.

### 3. Create a Pinecone index

Create an index **with integrated embedding**, mapped to a field named `text`. The app sends plain text and Pinecone creates the vectors.

### 4. Set up the database

```bash
docker compose up -d       # PostgreSQL on port 5438
npx prisma migrate dev
```

If the Postgres container exits on startup, change `postgres:latest` to `postgres:17` in `docker-compose.yml`.

### 5. Run

In three terminals:

```bash
npm run dev                   # app: http://localhost:3000
npx inngest-cli@latest dev    # job dashboard: http://localhost:8288
ngrok http 3000               # tunnel for webhooks
```

Sign in with GitHub, install the app on a test repository from the dashboard, optionally sync that repository, then open a pull request.

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Production build |
| `npm run lint` | ESLint |
| `npm run check` | Self-checks for the pure logic (deduplication, status, coverage note, pricing, retry) |

## Project structure

Code is grouped by feature, not by file type.

```
app/              pages and API routes
features/
  auth/           sign-in and route protection
  github/         app client, installation, webhook handler
  reviews/        the review pipeline
  repo-sync/      codebase indexing
  billing/        subscriptions and usage limits
  dashboard/      dashboard UI
  settings/       plan and profile data
  ai/ inngest/ pinecone/    service clients
components/       shared UI components
lib/              database and auth setup
prisma/           schema and migrations
proxy.ts          route guard (Next.js 16's name for middleware)
```

## Limitations

This is a portfolio project. **Do not host it for other people yet.**

- Linking a GitHub installation and syncing a repository need stronger ownership checks.
- The monthly limit is not strictly enforced.
- Very large pull requests are only partly reviewed, or can fail.
- Reviews are a single summary comment, not line-by-line comments, and each new push adds another.
- Review quality is not measured, and the free model can differ from one request to the next.
