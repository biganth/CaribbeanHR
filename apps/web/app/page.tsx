import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createServerClient } from "@poultry-pro/auth";

/**
 * Root page — redirects based on auth state.
 *
 * Authenticated users go to /dashboard.
 * Unauthenticated users go to /login.
 */
export default async function RootPage() {
  const cookieStore = await cookies();

  const supabase = createServerClient({
    get(name: string) {
      return cookieStore.get(name)?.value;
    },
    set() {},
    remove() {},
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    redirect("/dashboard");
  } else {
    redirect("/login");
  }
}
