import "server-only";
import { creativeIndex, digest, lookup } from "./creativeText";
import { unstable_cache } from "next/cache";
import { gzipSync, gunzipSync } from "node:zlib";

import {
  catalog,
  clean,
  safe,
  type AdIndex,
} from "@/components/marketing/catalog";

export async function read(
  org: string,
  source: string,
  select: string,
  params: Record<string, string>,
) {
  const url = new URL("/rest/v1/rm_ads", process.env.NEXT_PUBLIC_SUPABASE_URL);
  url.search = new URLSearchParams({
    ...params,
    organization_id: "eq." + org,
    source: "eq." + source,
    select,
  }).toString();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw Error("Missing credentials");
  const res = await fetch(url, {
    headers: {
      apikey: key,
      ...(key.startsWith("sb_secret_")
        ? {}
        : { Authorization: "Bearer " + key }),
    },
    cache: "no-store",
    signal: AbortSignal.timeout(18000),
  });
  if (!res.ok) throw Error("Inventory unavailable");
  return res.json();
}

// Compact, tenant-specific snapshots survive serverless cold starts. New observations
// select a new snapshot; the previous version stays available to in-flight readers.
const revision = unstable_cache(
  async (org: string, source: string) => {
    const [row] = await read(org, source, "last_seen", {
      order: "last_seen.desc",
      limit: "1",
    });
    return row?.last_seen ?? "empty";
  },
  ["marketing-revision-v1"],
  { revalidate: 120 },
);

const snapshot = unstable_cache(
  async (org: string, source: string, version: string) => {
    if (version === "empty") return "";
    // The collector uses 32 hex characters as ID. Disjoint ranges avoid
    // offset drift during collection and keep concurrency bounded.
    const cuts = source === "google" ? ["", "4", "8", "c"] : [""];
    const groups = await Promise.all(
      cuts.map(async (lower, i) => {
        const upper = cuts[i + 1];
        const rows: AdIndex[] = [];
        let cursor = "";
        for (;;) {
          const batch: (AdIndex & { image_url: string | null })[] = await read(
            org,
            source,
            "id,ad_id,image_url,competitor,advertiser,country,status,first_seen,last_seen,format:payload->>format,headline:payload->>headline,description:payload->>description,domain:payload->>domain",
            {
              order: "id.asc",
              limit: "1000",
              ...(upper ? { id: "lt." + upper } : {}),
              ...(cursor || lower
                ? {
                    and:
                      "(id." + (cursor ? "gt." + cursor : "gte." + lower) + ")",
                  }
                : {}),
            },
          );
          if (!batch.length) break;
          for (const { image_url, ...row } of batch)
            rows.push({
              ...row,
              hasPreview: !!image_url,
              imageKey: image_url ? digest(image_url) : undefined,
              headline: clean(row.headline),
              description: clean(row.description).slice(0, 1800),
            });
          if (batch.length < 1000) break;
          cursor = batch[batch.length - 1].id;
        }

        return rows;
      }),
    );
    return gzipSync(JSON.stringify(groups.flat()), { level: 3 }).toString(
      "base64",
    );
  },
  ["marketing-compact-v3"],
  { revalidate: 21600 },
);
async function page(
  org: string,
  source: string,
  version: string,
  params: URLSearchParams,
) {
  const blob = await snapshot(org, source, version);
  const rows: AdIndex[] = blob
    ? JSON.parse(gunzipSync(Buffer.from(blob, "base64")).toString())
    : [];
  if (params.get("q")?.trim()) {
    const index = await creativeIndex(org);
    for (const row of rows) row.ocr = lookup(index, row.imageKey);
  }
  const data = catalog(rows, params);
  const ids = [...new Set(data.items.flatMap((a) => [a.id, a.imageRowId].filter((id): id is string => !!id)))];
  const details: { id: string; image_url: string | null; video_url: string | null; payload: Record<string, unknown> }[] = ids.length
    ? await read(org, source, "id,image_url,video_url,payload", {
        id: "in.(" + ids.join(",") + ")",
      })
    : [];
  const items = data.items.map((row) => {
    const d = details.find((d) => d.id === row.id);
    const image = details.find((d) => d.id === (row.imageRowId || row.id));
    const p = d?.payload ?? {};
    const raw = [image?.image_url, image?.payload?.image_url, d?.image_url, p.image_url].find((v) => !!safe(v));
    const url = safe(raw);
    return {
      ...row,
      image_url: url,
      imageKey: typeof raw === "string" ? digest(raw) : row.imageKey,
      proxy_url: url ? "/api/marketing/preview?source=" + source + "&id=" + encodeURIComponent(image?.id || row.id) + "&v=" + digest(url).slice(0, 16) : undefined,
      video_url: safe(d?.video_url) ?? safe(p.video_url),
      landing_url: safe(p.landing_url),
      source_url: safe(p.source_url),
      cta: clean(p.cta),
      match: clean(p.match),
      started_on: clean(p.started_on),
      ended_on: clean(p.ended_on),
      first_shown: clean(p.first_shown),
      last_shown: clean(p.last_shown),
      platforms: Array.isArray(p.platforms) ? p.platforms.map(clean) : [],
    };
  });

  return { ...data, items };
}
const featured = unstable_cache(
  (org: string, source: string, version: string) =>
    page(org, source, version, new URLSearchParams()),
  ["marketing-featured-v3"],
  { revalidate: 3600 },
);
export async function getAds(
  org: string,
  source: string,
  params: URLSearchParams,
  warm = false,
) {
  const ocr = creativeIndex(org);
  let version = await revision(org, source);
  if (warm) {
    const [row] = await read(org, source, "last_seen", {
      order: "last_seen.desc",
      limit: "1",
    });
    version = row?.last_seen ?? "empty";
  }
  const response = [...params].some(
    ([k, v]) => k !== "source" && v && !(k === "page" && v === "1"),
  )
    ? page(org, source, version, params)
    : featured(org, source, version);
  const data = await response;
  // Serve the library even if object storage is slow. Search requires the complete index.
  const index = await (warm || params.get("q")
    ? ocr
    : Promise.race([
        ocr,
        new Promise<undefined>((resolve) => setTimeout(resolve, 600)),
      ]));
  return {
    ...data,
    items: data.items.map(({ imageKey, imageRowId, ...ad }) => {
      const entry = imageKey ? index?.urls[imageKey] : undefined;
      const currentHash = entry?.hash ?? entry?.preview_hash;
      const hash = currentHash && index?.previews?.[currentHash] ? currentHash : index?.creativePreviews?.[source + ":" + ad.ad_id];
      return {
        ...ad,
        preview_url: hash && index?.previews?.[hash] ? "/api/marketing/preview?hash=" + hash : undefined,
        ocr: lookup(index, imageKey) ?? ad.ocr,
      };
    }),
  };
}
