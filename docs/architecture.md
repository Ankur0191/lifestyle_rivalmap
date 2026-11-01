# Aspire Rivalmap — Frontend Foundation

## Product direction

Rivalmap is designed as a premium global intelligence terminal for Aspire Lifestyles. The customer experience is organised around two commercial outcomes:

1. Opportunity intelligence.
2. Existing competitor intelligence.

The product uses an executive-first surface with engineering inspection one level deeper. Findings must be traceable to source evidence.

## Confirmed architecture preferences

- Database: Supabase PostgreSQL.
- Frontend: Next.js on Vercel.
- Execution: Hybrid — GitHub Actions for scheduled and batch workers, with optional queue/container workers for higher-frequency or long-running tasks.
- Rollout: Progressive — shared contracts and foundation first, then a reference pillar, then expand.
- Geography: Global.
- Service lines: all seven Aspire service lines.
- Monitoring priority: balanced across opportunity and competitor intelligence.

## Repository boundaries

### `lifestyle_rivalmap`

Customer-facing frontend, application API, workspace configuration, orchestration, opportunity and competitor experiences.

### Shared contracts repository

A future `rivalmap-intelligence-contracts` repository should own versioned schemas, enums, validation and common client contracts.

### Worker template repository

A future `rivalmap-worker-template` repository should define the standard job claim, execution, logging, retry, idempotency and result-writing lifecycle.

### Pillar repositories

The twelve pillars should be independently versioned and independently executable. They should share contracts and the common Supabase data model rather than create separate databases.

## Data and security principles

- PostgreSQL is the operational system of record.
- Evidence and event records are shared canonical public research where permitted.
- Customer-specific scoring, opportunity assessments, notes and commercial activity remain workspace-scoped.
- Every workspace-owned row must be authorised by workspace membership.
- Exposed tables require RLS and least-privilege grants.
- Service-role and worker secrets must never be exposed in browser code.
- Worker execution must be idempotent and recoverable.

## Current frontend implementation

- Next.js App Router and TypeScript.
- Light theme by default, persistent dark-mode toggle.
- Shared navigation shell and command palette.
- Command Terminal landing page.
- Service Registry with six platform capabilities and twelve intelligence pillars.
- Intelligence Systems page with a pillar inspector.
- Structured placeholder pages for the remaining product areas.

## Honest integration boundary

This repository currently contains a frontend foundation only. Supabase, authentication, worker dispatch, live findings, opportunity records, competitor records, graph data and report generation are not connected yet. The interface deliberately shows these as not connected rather than fabricating operational data.
