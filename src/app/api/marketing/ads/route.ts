import { getTenantContext } from "@/lib/tenant/getTenantContext";
import { getAds } from "@/lib/marketingCache";
export async function GET(request: Request) {
  const { tenant, serverUser } = await getTenantContext();
  if (!tenant || serverUser?.member?.organizationId !== tenant.id)
    return new Response(null, { status: 403 });
  const params = new URL(request.url).searchParams,
    source = params.get("source");
  if (source !== "google" && source !== "meta")
    return new Response(null, { status: 400 });
  try {
    return Response.json(await getAds(tenant.id, source, params), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    return Response.json(
      { error: "Unable to load advertising records." },
      { status: 503 },
    );
  }
}
