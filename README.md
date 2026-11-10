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

The UI can be inspected with preview records before Supabase is configured. To enable authentication and live workspace access, provide:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (the legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY` is also accepted)

The publishable key is used by the browser and cookie-backed server client; PostgreSQL row-level security enforces user and workspace access. Never expose a service-role key through a `NEXT_PUBLIC_*` variable. The existing service-role helper is intended only for isolated server-side administrative jobs, not user-facing reads or writes.

In Supabase Authentication settings, configure the Site URL and allowed redirect URLs for your local and deployed app, including `http://localhost:3000/auth/callback` and your deployed origin's `/auth/callback` route. Email/password signup sends users through the PKCE callback before workspace onboarding.

## Authentication and workspace onboarding

1. A user registers with a work email and password.
2. When email confirmation is enabled, the user confirms their address and returns through `/auth/callback`.
3. A pre-provisioned company CEO opens the company-specific `/onboarding/claim?organizationId=<workspace UUID>` link, signs in with a verified email address and enters the one-time claim code. The database verifies the token and assigns the authenticated user as CEO exactly once.
4. Other companies in the same lifestyle-concierge vertical can create an independent workspace. The authenticated creator becomes that company's CEO; the database provisions the workspace roles, role preference defaults, pillar access and settings transactionally.
5. A user with multiple existing memberships can choose their active workspace. The chosen workspace is stored in the user's own `user_preferences` row.

The code does not automatically invite teammates yet. Team invitations and role assignment remain a separate next step.

## Preview data integrity

Records in `src/data/mockIntelligence.ts` and `src/data/mockExpansion.ts` are illustrative UI scenarios, not claims of live market activity. Financial and governance values are intentionally left blank until attributable disclosures are connected. The service-positioning matrix is a qualitative preview hypothesis with zero verified source counts.

## Validation

```bash
npm run typecheck
npm run build
```
