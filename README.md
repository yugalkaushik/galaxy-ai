# NextFlow

Pixel-perfect LLM workflow builder clone — React Flow canvas, Google Gemini execution, Trigger.dev tasks.

## Prerequisites

- **Node.js** 20+
- **PostgreSQL** database (Neon recommended — [neon.tech](https://neon.tech))
- **FFmpeg** installed locally (for image cropping)

## Setup

```bash
# 1. Clone and install
git clone <repo-url> && cd nextflow
npm install

# 2. Copy environment variables
cp .env.example .env
```

## Environment Variables

Fill in `.env` with real values:

| Key | Where to get it |
|---|---|
| `DATABASE_URL` | [Neon](https://neon.tech) — `postgresql://user:pass@ep-xxx.us-east-2.aws.neon.tech/nextflow?sslmode=require` |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | [Clerk Dashboard](https://dashboard.clerk.com) → API Keys |
| `CLERK_SECRET_KEY` | [Clerk Dashboard](https://dashboard.clerk.com) → API Keys |
| `GOOGLE_AI_API_KEY` | [Google AI Studio](https://aistudio.google.com/apikey) → Create API Key |
| `TRIGGER_SECRET_KEY` | [Trigger.dev](https://trigger.dev) → Project → Environments & API Keys → Dev key (`tr_dev_...`) |
| `TRANSLOADIT_KEY` | [Transloadit](https://transloadit.com) → Credentials → API Key |
| `TRANSLOADIT_SECRET` | [Transloadit](https://transloadit.com) → Credentials → API Secret |
| `TRANSLOADIT_TEMPLATE_ID` | [Transloadit](https://transloadit.com) → Templates → Create one → copy ID |
| `NEXT_PUBLIC_APP_URL` | `http://localhost:3000` for local dev |

```bash
# 3. Generate Prisma client and run migrations
npx prisma generate
npx prisma migrate dev --name init

# 4. Start dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Pages

| Route | Description |
|---|---|
| `/sign-in` · `/sign-up` | Clerk authentication |
| `/dashboard` | Workflow list — create, open, rename, delete |
| `/workflow/[id]` | Canvas builder with history panel |

## Tech Stack

Next.js 16 (App Router) · TypeScript (strict) · Tailwind CSS v4 · Prisma 7 · PostgreSQL · Clerk · React Flow · Trigger.dev · Transloadit · FFmpeg · Zustand · Zod · Google Gemini · Lucide React

## Deploy

```bash
npx next build
```

Deploy to Vercel. Set all environment variables in the Vercel project dashboard and update `NEXT_PUBLIC_APP_URL` to the production URL.
