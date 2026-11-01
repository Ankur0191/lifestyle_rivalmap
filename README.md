# Rivalmap — Aspire Global

The customer-facing intelligence workspace for Aspire Lifestyles.

## Frontend foundation

- Next.js App Router + TypeScript
- Warm light theme by default, with a persistent dark-mode toggle
- Executive Command Terminal
- Service Registry: six platform capabilities and twelve intelligence pillars
- Intelligence Systems view with all twelve pillars
- Explicit lifecycle labels: Pending, Under construction, Live

## Architecture direction

The frontend is designed to integrate with Supabase-backed services and independently deployed intelligence workers. No live backend integration is configured in this initial frontend foundation; the UI intentionally avoids fabricated findings, activity counts, and execution states.

## Local development

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

See `docs/architecture.md` for the current system boundaries and implementation notes.
