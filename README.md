# Company Research Assistant

AI-powered company research tool. Give it a company name or a website URL and it will:

1. Resolve the official website (via Serper.dev search, if a name was given)
2. Crawl the site (home / about / products / services / solutions / contact / pricing), skipping login and irrelevant pages
3. Gather supporting public info via Serper.dev (contact details, competitor candidates)
4. Send everything to an AI model on **OpenRouter** (user-selectable) to produce a structured brief: summary, products/services, AI-generated pain points, and competitors
5. Render the result in a chat-style interface
6. Generate a downloadable, professional **PDF report** on demand

No auth, no database — everything is stateless per request.

## Stack

- **Next.js 14** (App Router) — single unified project, deploys as-is to Vercel
- **API routes** (`app/api/*`) act as the backend — search, crawl, AI orchestration, PDF generation
- **cheerio** for HTML parsing/crawling
- **@react-pdf/renderer** for PDF generation (pure JS, works in serverless functions — no headless browser needed)
- **Tailwind CSS** for styling

## Project structure

```
app/
  api/
    research/route.ts   # main pipeline: resolve site -> crawl -> search -> AI analysis
    models/route.ts      # lists available OpenRouter models for the dropdown
    pdf/route.ts          # generates the downloadable PDF report
  layout.tsx
  page.tsx
  globals.css
components/
  ChatInterface.tsx      # chat UI, settings panel, message flow
  ProgressTrail.tsx       # live "stages" indicator while researching
  ReportCard.tsx           # renders the structured report + download button
lib/
  serper.ts       # Serper.dev search: website discovery, info, competitors
  crawler.ts       # website crawler (relevant-page discovery + text extraction)
  openrouter.ts     # OpenRouter chat completion + model listing
  types.ts
```

## Setup

```bash
npm install
cp .env.local.example .env.local
```

You need two API keys:

- **Serper.dev**: https://serper.dev (free tier available)
- **OpenRouter**: https://openrouter.ai/keys

You can either:
- Put them in `.env.local` (`SERPER_API_KEY`, `OPENROUTER_API_KEY`) — every user of the deployed app then shares your keys, or
- Leave `.env.local` empty and let each user paste their own keys into the in-app **Settings** panel (stored only in their browser's `localStorage`, sent per-request — never persisted server-side)

Run locally:

```bash
npm run dev
```

## Deploy (Vercel — recommended, matches the "single unified project" requirement)

```bash
npm i -g vercel
vercel
```

Or via the Vercel dashboard: import the repo, and (optionally) add `SERPER_API_KEY` / `OPENROUTER_API_KEY` as Environment Variables. No other config needed — Next.js API routes deploy automatically as serverless functions.

Also works unmodified on Netlify (with the Next.js runtime plugin, auto-detected) or Cloudflare Pages (via `@cloudflare/next-on-pages`).

## Design notes

- The crawler stays same-origin, dedupes visited URLs, and explicitly skips login/signup/cart/account/privacy/terms pages while prioritizing about/product/service/solution/contact/pricing pages (max 6 pages, 8s timeout per page) to stay within hackathon time/robustness constraints.
- All external calls (Serper, crawler, OpenRouter) are wrapped in timeouts and `try/catch`; a single failed subpage or search call degrades gracefully rather than failing the whole request.
- The AI is instructed to return strict JSON and the response is defensively parsed (fenced-code-block stripping, brace extraction) with clear error surfacing to the UI if parsing fails.
- The model dropdown is populated live from OpenRouter's `/models` endpoint, satisfying "allow users to choose any AI model supported by OpenRouter" (falls back to a hardcoded shortlist if that call fails).

## Possible next steps (not required, noted for completeness)

- Stream real progress events (SSE) instead of the simulated stage timer
- Cache repeated lookups for the same domain within a session
- Add a lightweight competitor-website verification pass (HEAD request) before display
