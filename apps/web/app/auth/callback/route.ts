import { NextResponse } from "next/server";
import { createServerClient } from "@poultry-pro/auth";
import { cookies } from "next/headers";

/**
 * OAuth callback route handler.
 *
 * Supabase redirects here after the user authenticates with an OAuth provider
 * (e.g. Google). The URL contains a `code` query parameter that we exchange
 * for a session using the Supabase server client.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  if (code) {
    const cookieStore = await cookies();

    const supabase = createServerClient({
      get(name: string) {
        return cookieStore.get(name)?.value;
      },
      set(name: string, value: string, options: Record<string, unknown>) {
        cookieStore.set({ name, value, ...options });
      },
      remove(name: string, options: Record<string, unknown>) {
        cookieStore.set({ name, value: "", ...options });
      },
    });

    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      return NextResponse.redirect(`${origin}/dashboard`);
    }
  }

  // If there's no code or the exchange failed, redirect to login.
  return NextResponse.redirect(`${origin}/login`);
}
