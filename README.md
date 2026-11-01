# Rivalmap — Aspire Global

The customer-facing intelligence workspace for Aspire Lifestyles.

## Frontend

- Next.js App Router + TypeScript
- Desktop-first 16:9 command terminal, optimised for 1920×1080 and responsive at smaller sizes
- Slate Minimal (light) and Midnight Indigo (dark) themes
- Persistent theme toggle
- Large, executive-readable typography
- Five-Minute Briefing with clickable development details, regional map markers, impact matrix and briefing sequence
- Service Registry: six platform capabilities and twelve intelligence pillars
- Explicit lifecycle labels: Pending, Under construction, Live

## Preview data

The Five-Minute Briefing currently uses clearly labelled illustrative scenarios to demonstrate the interaction model. They are not live market findings. Live intelligence, opportunity records, competitor data, evidence, authentication and worker dispatch will be connected after the Supabase and worker foundations are implemented.

## Local development

```bash
npm install
npm run dev
```

## Build

```bash
npm run typecheck
npm run build
```

See `docs/architecture.md` and `docs/service-lifecycle.md` for architecture and service acceptance policy.
