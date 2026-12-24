# Aspire document monitoring

The Lifestyle project runs one scheduled Edge Function. The database checks every five minutes for a due source. No GitHub Actions schedule is needed. Supabase Cron and pg_net must be available. The migration seeds only the specified Aspire organisation in the Lifestyle project. Change the project URL and tenant explicitly for a separate deployment.

The gateway JWT check is off for this function. Each POST requires a random ticket issued by the database, stored only as a digest in the ticket table, valid for two minutes and consumed by a service-only RPC. The request cannot select a URL or tenant. An expired lease can be reclaimed after ten minutes. Programme scans repeat daily and other channels every 72 hours. Failures retry after 6–48 hours. To pause, disable the aspire-monitor job in Supabase Cron. Review source failures in Opportunities and HTTP responses in Supabase before retrying.

The demo restricts requests to the 50 exact HTTPS pages in markets.json and 118 in sources.json. Link discovery is disabled. The five markets have ten programmes each. These are curated prospects, with no rank or customer status implied. Only explicitly documented programme relationships are labelled. The migration pauses previous monitors and retains their history. Update the manifest and migration together to change scope. The UI still uses the session client and database access policies.

Server denials, redirects, oversized content (over nine million bytes), JavaScript-only pages and unreadable PDFs can prevent a refresh. No login automation or OCR is included. The UI shows up to two recent evidence versions per source within a 500-version window. A provider mention alone does not establish a deal, and its absence does not establish termination.

Optional recommendations require Edge Function secrets OPENAI_API_KEY and ASPIRE_AI_ENABLED=true. Keep disabled until a budget and data handling have been agreed. Only changed, nonempty programme findings are eligible. One Responses API call per change sends at most three public excerpts with no social replies, caps output at 160 tokens and requests store=false. Failed model calls do not block document capture. No historical backfill runs on activation.

Run node --test tests/*.mjs from the repository root. Verify anonymous access is denied, test tenant read policies and check successful scans after deployment.

## Headless fallback

Deploy the monitor_render migration and the Next.js app before deploying the five worker files (index.js, core.js, reader.js, markets.json and sources.json). The Vercel POST route /api/monitor-render consumes a one-use ticket tied to a live lease through the anonymous Supabase RPC. The app must use this same project. No URL or browser commands are accepted from callers. No new scheduler or credentials are required.

The worker directly requests configured public pages without consulting robots.txt, including where crawler directives would disallow a path. Review the source list and disable any sources that require exclusion. The worker follows up to five same-origin redirects and caps direct reads at 3 MB. Only eligible failures or known dynamic shells get a second read. Vercel fetches up to 9 MB and runs HTML in fresh headless Chromium with same-origin GET assets and a bounded wait. PDFs use text extraction. Access denials, challenges and authentication redirects stop processing. Some sites require external assets, OCR or authorized feeds. Inspect read_method, static_issue, failure and jsonb_array_length(findings) together. A successful read with zero findings is not evidence of a provider change. The initial parser upgrade can change the evidence baseline.
