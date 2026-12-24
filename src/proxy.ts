import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

const SUPABASE_PUBLIC_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const SUPABASE_CONFIGURED = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL && SUPABASE_PUBLIC_KEY
);

const PUBLIC_PATHS = ["/login", "/signup", "/invite", "/auth"];

function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  );
}

function withRefreshedCookies(
  response: NextResponse,
  redirectResponse: NextResponse
): NextResponse {
  response.cookies.getAll().forEach((cookie) => {
    redirectResponse.cookies.set(cookie);
  });
  return redirectResponse;
}

/**
 * Next.js 16 request proxy:
 * - Refresh Supabase's cookie session.
 * - Forward the hostname to server components for future custom-domain routing.
 * - Protect app routes while leaving login, signup and auth callbacks public.
 *
 * Tenant authorization is intentionally handled by authenticated membership
 * queries in the server layout; no service-role key is used here.
 */
export async function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === "/api/monitor-render") return NextResponse.next();
  if (!SUPABASE_CONFIGURED || !SUPABASE_PUBLIC_KEY) {
    // Keep local preview mode available before environment configuration.
    return NextResponse.next();
  }

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-hostname", request.nextUrl.hostname);

  let response = NextResponse.next({
    request: { headers: requestHeaders },
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    SUPABASE_PUBLIC_KEY,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet) => {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          requestHeaders.set("cookie", request.cookies.toString());
          response = NextResponse.next({
            request: { headers: requestHeaders },
          });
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

  const pathname = request.nextUrl.pathname;

  if (!user && !isPublicPath(pathname)) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("redirect", pathname);
    return withRefreshedCookies(
      response,
      NextResponse.redirect(loginUrl)
    );
  }

  const inviteMode = request.nextUrl.searchParams.get("mode") === "invite";

  if (user && pathname === "/login" && !inviteMode) {
    return withRefreshedCookies(
      response,
      NextResponse.redirect(new URL("/", request.url))
    );
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon\\.ico).*)"],
};
