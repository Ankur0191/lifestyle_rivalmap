import "server-only";
import { createHash } from "node:crypto";
import { gunzipSync } from "node:zlib";
import type { CreativeText } from "@/components/marketing/catalog";

export const digest = (s: string) =>
  createHash("sha256").update(s).digest("hex");
export async function storage(org: string, path: string, body?: string) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const url = new URL(
    "/storage/v1/object/rm-creative-text/" + org + "/" + path,
    process.env.NEXT_PUBLIC_SUPABASE_URL,
  );
  return fetch(url, {
    method: body ? "POST" : "GET",
    body,
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(6000),
    headers: {
      apikey: key,
      ...(key.startsWith("sb_secret_")
        ? {}
        : { Authorization: "Bearer " + key }),
      ...(body
        ? { "Content-Type": "application/json", "x-upsert": "true" }
        : {}),
    },
  });
}
type Index = {
  urls: Record<string, { hash?: string; preview_hash?: string }>;
  results: Record<string, CreativeText>;
  previews?: Record<string, boolean>;
  creativePreviews?: Record<string, string>;
};
type Entry = { at: number; data?: Index; pending?: Promise<Index | undefined> };
const local = new Map<string, Entry>();
export function creativeIndex(org: string) {
  let entry = local.get(org);
  if (!entry) {
    if (local.size >= 6) local.delete(local.keys().next().value!);
    entry = { at: 0 };
    local.set(org, entry);
  }
  const slot = entry;
  if (slot.at > Date.now()) return Promise.resolve(slot.data);
  if (!slot.pending)
    slot.pending = (async () => {
      try {
        const r = await storage(org, "index-v1.gz");
        if (!r.ok) throw Error();
        const index: Index = JSON.parse(
          gunzipSync(Buffer.from(await r.arrayBuffer()), {
            maxOutputLength: 64000000,
          }).toString(),
        );
        if (!index.results || !index.urls) throw Error();
        slot.data = index;
        slot.at = Date.now() + 180000;
      } catch {
        slot.at = Date.now() + 20000;
      } finally {
        slot.pending = undefined;
      }
      return slot.data;
    })();
  return slot.pending;
}
export function lookup(index: Index | undefined, urlKey?: string) {
  if (!urlKey || !index) return undefined;
  const entry = index.urls[urlKey];
  if (!entry) return undefined;
  return entry.hash
    ? index.results[entry.hash]
    : { status: "unavailable" as const, text: "" };
}
