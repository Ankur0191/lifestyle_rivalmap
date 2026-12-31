import { getTenantContext } from "@/lib/tenant/getTenantContext";
import { storage } from "@/lib/creativeText";
import { read } from "@/lib/marketingCache";

const CDN_DOMAINS = ["fbcdn.net", "cdninstagram.com", "googleusercontent.com", "gstatic.com", "googlesyndication.com", "ytimg.com", "ggpht.com", "2mdn.net"];
const MAX = 4_000_000;
function allowed(value: unknown): URL | undefined {
  try {
    const u = new URL(String(value));
    if (u.protocol === "https:" && !u.username && !u.password && !u.port &&
        CDN_DOMAINS.some(d => u.hostname === d || u.hostname.endsWith("." + d))) return u;
  } catch {}
}
async function image(response: Response) {
  if (!response.ok || !response.body) return null;
  const type = response.headers.get("content-type")?.split(";")[0].toLowerCase() || "";
  if (!["image/jpeg","image/png","image/webp","image/gif","image/avif"].includes(type)) return null;
  if (Number(response.headers.get("content-length")) > MAX) return null;
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const {done, value} = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX) { await reader.cancel(); return null; }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  if (!size) return null;
  const body = new Uint8Array(size);
  let at = 0;
  for (const chunk of chunks) { body.set(chunk, at); at += chunk.length; }
  return new Response(body, {headers: {
    "Content-Type": type, "Cache-Control": "private, max-age=3600",
    "X-Content-Type-Options": "nosniff", "Cross-Origin-Resource-Policy": "same-origin",
  }});
}
export async function GET(request: Request) {
  const { tenant, serverUser } = await getTenantContext();
  if (!tenant || serverUser?.member?.organizationId !== tenant.id) return new Response(null, {status:403});
  const p = new URL(request.url).searchParams;
  const hash = p.get("hash");
  try {
    if (hash) {
      if (!/^[a-f0-9]{64}$/.test(hash)) return new Response(null, {status:400});
      const r = await storage(tenant.id, "previews/v1/" + hash + ".webp");
      return await image(r) ?? new Response(null, {status:404, headers:{"Cache-Control":"no-store"}});
    }
    const id = p.get("id"), source = p.get("source");
    if (!id || !/^[a-zA-Z0-9_:-]{1,150}$/.test(id) || (source !== "google" && source !== "meta")) return new Response(null, {status:400});
    const [row] = await read(tenant.id, source, "image_url,payload", {id:"eq."+id, limit:"1"});
    if (!row) return new Response(null, {status:404});
    const candidates = [...new Set([row.image_url, row.payload?.image_url])];
    for (const candidate of candidates) {
      const u = allowed(candidate);
      if (!u) continue;
      try {
        // Never forward user credentials or accept arbitrary client URLs.
        const r = await fetch(u, {redirect:"error", cache:"no-store", signal:AbortSignal.timeout(6500), headers:{"Accept":"image/avif,image/webp,image/png,image/jpeg,image/gif"}});
        const result = await image(r);
        if (result) return result;
      } catch {}
    }
  } catch {}
  return new Response(null, {status:404, headers:{"Cache-Control":"no-store"}});
}
