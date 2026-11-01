import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

/**
 * Route protection middleware — Phase 1.
 *
 * Per request:
 *   1. Refresh Supabase auth session (keeps cookies valid).
 *   2. Forward x-hostname header so Server Components can resolve tenant.
 *   3. Enforce authentication — redirect to /login if unauthenticated.
 *
 * WHY NOT tenant resolution here:
 *   Tenant resolution (resolveTenant.ts) uses createServiceRoleClient which
 *   imports next/headers — not available in Edge middleware. Instead, middleware
 *   forwards the raw hostname via x-hostname header, and the layout Server
 *   Component calls resolveTenant() and injects the resolved x-tenant-id.
 *
 * PUBLIC ROUTES (no auth required):
 *   /login        Authentication entry
 *   /signup       New account creation
 *   /invite/*     Org invitation links
 *   /auth/*       Supabase auth callbacks (PKCE exchange)
 */

const SUPABASE_CONFIGURED = !!(
  process.env.NEXT_PUBLIC_SUPABASE_URL &&
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

const PUBLIC_PATHS = ["/login", "/signup", "/invite", "/auth"];

function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some((p) => pathname.startsWith(p));
}

export async function proxy(request: NextRequest) {
  if (!SUPABASE_CONFIGURED) {
    // Local dev without Supabase — passthrough (mock data mode)
    return NextResponse.next();
  }

  // Forward x-hostname as an incoming request header. Setting it on the
  // response only makes it visible to the browser, not to headers() in Server Components.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-hostname", request.nextUrl.hostname);
  let response = NextResponse.next({ request: { headers: requestHeaders } });

  // ── 1. Refresh auth session ────────────────────────────────────────────────
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet) => {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          requestHeaders.set("cookie", request.cookies.toString());
          response = NextResponse.next({ request: { headers: requestHeaders } });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // ── 2. Forward hostname for server-side tenant resolution ─────────────────
  // Server Components read this via headers() to call resolveTenant().
  // ── 3. Auth enforcement ────────────────────────────────────────────────────
  const pathname = request.nextUrl.pathname;

  if (!user && !isPublicPath(pathname)) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Authenticated users visiting /login → redirect home
  if (user && pathname === "/login") {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon\\.ico).*)",
  ],
};
