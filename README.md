# Aspire Lifestyles — Rivalmap Intelligence Workspace

A customer-specific Rivalmap intelligence workspace for Aspire Lifestyles.

The frontend retains the established Rivalmap competitive-intelligence interface and adapts its research vocabulary to the concierge, premium cardholder, travel, loyalty, employee-benefits, experiences and digital-concierge ecosystem.

## Run locally

```bash
npm ci
cp .env.local.example .env.local
npm run dev
```

Open `http://localhost:3000`.

## Environment

The UI can be inspected with preview records before a Supabase project is configured. To connect a workspace, provide:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`

Privileged server-side operations may additionally require `SUPABASE_SERVICE_ROLE_KEY`. Never expose that key through a `NEXT_PUBLIC_*` variable.

## Preview data integrity

Records in `src/data/mockIntelligence.ts` and `src/data/mockExpansion.ts` are illustrative UI scenarios, not claims of live market activity. Financial and governance values are intentionally left blank until attributable disclosures are connected. The service-positioning matrix is a qualitative preview hypothesis with zero verified source counts.

## Validation

```bash
npm run typecheck
npm run build
```
