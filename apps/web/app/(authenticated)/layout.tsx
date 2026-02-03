import React from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerClient } from "@poultry-pro/auth";
import { AuthHeader } from "./auth-header";

/**
 * Authenticated layout wrapper.
 *
 * Checks for a valid Supabase session on every request.
 * If no session exists the user is redirected to /login.
 * Otherwise renders children with a header showing user info and logout.
 */
export default async function AuthenticatedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();

  const supabase = createServerClient({
    get(name: string) {
      return cookieStore.get(name)?.value;
    },
    set() {
      // Server Components cannot set cookies — handled by proxy.ts
    },
    remove() {
      // Server Components cannot remove cookies — handled by proxy.ts
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const displayName =
    user.user_metadata?.full_name ??
    user.user_metadata?.name ??
    user.email ??
    "User";

  const avatarUrl: string | undefined =
    user.user_metadata?.avatar_url ?? user.user_metadata?.picture;

  return (
    <div className="min-h-screen flex flex-col">
      <AuthHeader displayName={displayName} avatarUrl={avatarUrl} />
      <main className="flex-1">{children}</main>
    </div>
  );
}
