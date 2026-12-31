import { getTenantContext } from "@/lib/tenant/getTenantContext";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { creativeIndex, digest, lookup, storage } from "@/lib/creativeText";
import { read } from "@/lib/marketingCache";
import { clean, brand } from "@/components/marketing/catalog";
export const maxDuration = 150;
type Row = {
  id: string;
  ad_id: string;
  image_url: string | null;
  advertiser: string;
  competitor: string;
  country: string | null;
  status: string;
  payload: Record<string, unknown>;
};
type Answer = { body: string; cached: boolean; saved: boolean };
const pending = new Map<string, Promise<Answer>>();
async function breakdown(org: string, source: string, ids: string[]) {
  const [rows, index]: [Row[], Awaited<ReturnType<typeof creativeIndex>>] =
    await Promise.all([
      read(
        org,
        source,
        "id,ad_id,image_url,competitor,advertiser,country,status,payload",
        { id: "in.(" + ids.join(",") + ")" },
      ),
      creativeIndex(org),
    ]);
  if (rows.length !== ids.length) throw Error("selection");
  if (!index && rows.some((r) => r.image_url)) throw Error("storage");
  const items = ids.map((id) => {
    const row = rows.find((r) => r.id === id)!;
    const p = row.payload;
    const ocr = lookup(
      index,
      row.image_url ? digest(row.image_url) : undefined,
    );
    return {
      title: (
        "Ad intelligence · " +
        source +
        " · " +
        brand(row.competitor) +
        " · " +
        row.ad_id
      ).slice(0, 300),
      detail: [
        "Advertiser " +
          row.advertiser +
          " | Library filter " +
          (row.country || "global, unknown country") +
          " | " +
          row.status,
        [
          p.format,
          p.started_on,
          p.ended_on,
          p.first_shown,
          p.last_shown,
          p.domain,
          p.cta,
        ]
          .map(clean)
          .filter(Boolean)
          .join(" · ")
          .slice(0, 160),
        "OCR " +
          (ocr?.status || "no evidence") +
          " " +
          (ocr?.lang || "") +
          " " +
          (ocr?.text || "").slice(0, 850),
        clean(p.headline).slice(0, 155),
        clean(p.description),
      ]
        .join("\n")
        .slice(0, 1500),
    };
  });
  const file =
    "analysis/v1-" +
    digest(
      JSON.stringify([
        items,
        ids.map((id) => {
          const r = rows.find((x) => x.id === id)!;
          return index?.urls[digest(r.image_url || "")]?.hash ?? r.image_url;
        }),
      ]),
    ) +
    ".json";
  const key = org + "/" + file;
  const existing = pending.get(key);
  if (existing) return existing;
  const task = (async () => {
    const hit = await storage(org, file);
    if (hit.ok) {
      const { body } = await hit.json();
      if (body) return { body, cached: true, saved: true };
    } else if (![400, 404].includes(hit.status)) throw Error("storage");
    const client = await createServerSupabaseClient();
    const token = (await client.auth.getSession()).data.session?.access_token;
    const base = process.env.NEXT_PUBLIC_RIVALMAP_AI_API_URL?.trim().replace(
      /\/+$/,
      "",
    );
    if (!token || !base?.startsWith("https://")) throw Error("configuration");
    const res = await fetch(base + "/briefings/assist", {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(125000),
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        organization_id: org,
        task: "report",
        creativity: "focused",
        items,
      }),
    });
    if (!res.ok) throw Error("api");
    const { body } = await res.json();
    if (typeof body !== "string" || !body.trim()) throw Error("response");
    const saved = await storage(org, file, JSON.stringify({ body }))
      .then((r) => r.ok)
      .catch(() => false);
    return { body, cached: false, saved };
  })();
  pending.set(key, task);
  try {
    return await task;
  } finally {
    pending.delete(key);
  }
}
export async function POST(request: Request) {
  const { tenant, serverUser } = await getTenantContext();
  if (!tenant || serverUser?.member?.organizationId !== tenant.id)
    return new Response(null, { status: 403 });
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return new Response(null, { status: 415 });
  const { source, ids } = (await request.json().catch(() => null)) ?? {};
  if (
    !["google", "meta"].includes(source) ||
    !Array.isArray(ids) ||
    !ids.length ||
    ids.length > 12 ||
    new Set(ids).size !== ids.length ||
    !ids.every(
      (id) => typeof id === "string" && /^[A-Za-z0-9_:-]{1,150}$/.test(id),
    )
  )
    return new Response(null, { status: 400 });
  try {
    return Response.json(await breakdown(tenant.id, source, ids), {
      headers: { "cache-control": "private, no-store" },
    });
  } catch {
    return Response.json(
      {
        error:
          "Could not verify the ad evidence or generate an English breakdown. Please retry.",
      },
      { status: 503 },
    );
  }
}
