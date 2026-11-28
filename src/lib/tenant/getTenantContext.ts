import "server-only";

import { cache } from "react";
import { getServerUser } from "@/lib/auth/getServerUser";
import { resolveTenant } from "@/lib/tenant/resolveTenant";

/**
 * Request-scoped tenant/auth resolution shared by the app layout and pages.
 * React.cache deduplicates this work within a single server-render request;
 * it does not persist user or tenant data across requests.
 */
export const getTenantContext = cache(async () => {
  const tenant = await resolveTenant();
  const serverUser = await getServerUser(tenant?.id ?? null);
  return { tenant, serverUser };
});
