import { type NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@poultry-pro/auth";

/**
 * Public routes that do not require authentication.
 */
const PUBLIC_ROUTES = ["/", "/login", "/auth/callback"];

/**
 * Route prefixes that require admin or hr_manager role.
 * Role checks are deferred to page-level logic (proxy cannot query DB).
 * Proxy only enforces that the user is authenticated.
 */
const PROTECTED_PREFIXES = ["/(admin)", "/(portal)"];

function isPublicRoute(pathname: string): boolean {
  return PUBLIC_ROUTES.includes(pathname);
}

function isProtectedRoute(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

/**
 * Next.js 16 proxy — replaces middleware.ts.
 *
 * On every matched request:
 *  1. Refresh the Supabase auth session cookie (prevents expiry).
 *  2. Redirect unauthenticated users away from protected routes → /login.
 *  3. Redirect authenticated users away from /login → /dashboard.
 *  4. Pass through for public routes.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Create a response we can attach cookie mutations to.
  let response = NextResponse.next({
    request: { headers: request.headers },
  });

  // Build cookie accessors that read from the request and write to the response.
  const supabase = createServerClient({
    get(name: string) {
      return request.cookies.get(name)?.value;
    },
    set(name: string, value: string, options: Record<string, unknown>) {
      // Mirror the cookie on the request (for downstream SSR) and on the response.
      request.cookies.set({ name, value, ...options });
      response = NextResponse.next({
        request: { headers: request.headers },
      });
      response.cookies.set({ name, value, ...options });
    },
    remove(name: string, options: Record<string, unknown>) {
      request.cookies.set({ name, value: "", ...options });
      response = NextResponse.next({
        request: { headers: request.headers },
      });
      response.cookies.set({ name, value: "", ...options });
    },
  });

  // Refresh the session — this is a no-op if there is no session cookie, but
  // if there is one it silently refreshes it before it expires.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Unauthenticated user hitting a protected route → redirect to /login.
  if (!user && isProtectedRoute(pathname)) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = "/login";
    return NextResponse.redirect(loginUrl);
  }

  // Authenticated user visiting /login → redirect to /dashboard.
  if (user && pathname === "/login") {
    const dashboardUrl = request.nextUrl.clone();
    dashboardUrl.pathname = "/dashboard";
    return NextResponse.redirect(dashboardUrl);
  }

  return response;
}

/**
 * Only run the proxy on routes that matter — skip static assets and internals.
 */
export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon\\.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
