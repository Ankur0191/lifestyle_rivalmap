# Aspire document monitoring

The Lifestyle project runs one scheduled Edge Function. The database checks every ten minutes for a due source. No GitHub Actions schedule or external worker is needed. Supabase Cron and pg_net must be available. The migration seeds only the specified Aspire organisation in the Lifestyle project. Change the project URL and tenant explicitly for a separate deployment.

The gateway JWT check is off for this function. Each POST requires a random ticket issued by the database, stored only as a digest in the ticket table, valid for two minutes and consumed by a service-only RPC. The request cannot select a URL or tenant. An expired lease can be reclaimed after ten minutes. Successful scans become due after a day. Failures retry after 6–48 hours. To pause, disable the aspire-monitor job in Supabase Cron. Review source failures in Opportunities and HTTP responses in Supabase before retrying.

Discovery accepts static HTML links within the current HTTPS origin and skips redirects, login and application paths, query strings, and disallowed robots paths. Sources are limited to five approved hosts, two link levels, 60 monitored URLs per organisation and three million bytes per document. A site that requires JavaScript, a scanned PDF, or an inaccessible robots file may need manual review. No OCR or login automation is included. Do not promote candidate domains without confirming their ownership and permitted use.

History stores up to eight short excerpts per changed evidence set. Check the original clause and dates before attributing a provider. Page numbers refer to PDF order. A missing mention is not proof of termination. The dashboard shows the latest 180 version records. Public reply counts use a 90-day rolling window and English keyword rules, deduplicated by lowercase body per topic. A reply may appear in multiple topics.

Optional recommendations require Edge Function secrets OPENAI_API_KEY and ASPIRE_AI_ENABLED=true. Keep disabled until a budget and data handling have been agreed. Only changed, nonempty findings are eligible. One Responses API call per change sends at most three public excerpts with no social replies, caps output at 160 tokens and requests store=false. Failed model calls do not block document capture. No historical backfill runs on activation.

Run node --test tests/*.mjs from the repository root. Verify anonymous access is denied, test tenant read policies and check successful scans after deployment.
