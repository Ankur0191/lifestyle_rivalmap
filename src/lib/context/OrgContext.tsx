/**
 * OrgContext — passes the resolved organization ID from server to client components.
 *
 * The server layout resolves the org via resolveTenant() (service-role key).
 * Client components consume organizationId from this context instead of
 * re-resolving it themselves (which can fail due to RLS / cookie timing).
 */

"use client";

import { createContext, useContext } from "react";

type OrgContextValue = {
  organizationId: string | null;
  userId: string | null;
};

const OrgContext = createContext<OrgContextValue>({
  organizationId: null,
  userId: null,
});

export function OrgProvider({
  organizationId,
  userId,
  children,
}: {
  organizationId: string | null;
  userId: string | null;
  children: React.ReactNode;
}) {
  return (
    <OrgContext.Provider value={{ organizationId, userId }}>
      {children}
    </OrgContext.Provider>
  );
}

export function useOrgContext(): OrgContextValue {
  return useContext(OrgContext);
}
