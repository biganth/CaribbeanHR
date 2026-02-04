import { cookies } from "next/headers";
import type { ActionState } from "@poultry-pro/types";
import type { Database } from "@poultry-pro/db";
import { createServerClient } from "./supabase/server";
import { hasPermission } from "./rbac";

/**
 * Context injected into every authenticated server action.
 */
export interface AuthContext {
  userId: string;
  email: string;
  orgId: string;
  employeeId: string | null;
  role: string;
  userMetadata: Record<string, unknown>;
}

/**
 * Options for the withAuth wrapper.
 */
export interface WithAuthOptions {
  /** Permission string to check, e.g. "hr_employees.read" */
  permission?: string;
}

/**
 * Wrap a Server Action with authentication (and optional permission) checks.
 *
 * 1. Verifies the Supabase session via cookies.
 * 2. Optionally checks a permission string against the RBAC tables.
 * 3. Calls the inner action with an AuthContext.
 * 4. Returns a consistent ActionState<T> — errors are never thrown to the client.
 *
 * Usage:
 * ```ts
 * export const myAction = withAuth(
 *   async (input: { id: string }, ctx) => {
 *     // ctx.userId, ctx.email available
 *     return { result: "ok" };
 *   },
 *   { permission: "module.action" },
 * );
 * ```
 */
export function withAuth<TInput, TOutput>(
  action: (input: TInput, ctx: AuthContext) => Promise<TOutput>,
  options?: WithAuthOptions,
): (input: TInput) => Promise<ActionState<TOutput>> {
  return async (input: TInput): Promise<ActionState<TOutput>> => {
    const start = performance.now();

    try {
      // 1. Build a Supabase client from request cookies
      const cookieStore = await cookies();
      const supabase = createServerClient({
        get(name: string) {
          return cookieStore.get(name)?.value;
        },
        set() {
          // Server Actions cannot set cookies directly
        },
        remove() {
          // Server Actions cannot remove cookies directly
        },
      });

      // 2. Verify the session
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        return {
          success: false,
          error: "Unauthorized",
          metadata: { executionTimeMs: performance.now() - start },
        };
      }

      // 3. Resolve the user's org from their profile
      // Import db lazily to avoid circular dependency issues at module load time.
      const { db, profiles } = (await import("@poultry-pro/db")) as {
        db: Database;
        profiles: typeof import("@poultry-pro/db").profiles;
      };

      const { eq } = await import("drizzle-orm");
      const [profile] = await db
        .select({
          orgId: profiles.orgId,
          employeeId: profiles.employeeId,
          role: profiles.role,
        })
        .from(profiles)
        .where(eq(profiles.id, user.id))
        .limit(1);

      if (!profile?.orgId) {
        return {
          success: false,
          error: "No organization found for user",
          metadata: { executionTimeMs: performance.now() - start },
        };
      }

      // 4. Check permission if specified
      if (options?.permission) {
        const allowed = await hasPermission(db, user.id, options.permission);

        if (!allowed) {
          return {
            success: false,
            error: "Forbidden",
            metadata: { executionTimeMs: performance.now() - start },
          };
        }
      }

      // 5. Build context and call the wrapped action
      const ctx: AuthContext = {
        userId: user.id,
        email: user.email ?? "",
        orgId: profile.orgId,
        employeeId: profile.employeeId,
        role: profile.role,
        userMetadata: (user.user_metadata ?? {}) as Record<string, unknown>,
      };

      const data = await action(input, ctx);

      return {
        success: true,
        data,
        metadata: { executionTimeMs: performance.now() - start },
      };
    } catch (err) {
      // 6. Never throw to the client — always return ActionState
      const message =
        err instanceof Error ? err.message : "An unexpected error occurred";

      // Surface field-level validation errors if attached to the error
      const fieldErrors =
        err instanceof Error &&
        "fieldErrors" in err &&
        typeof (err as Record<string, unknown>).fieldErrors === "object"
          ? ((err as Record<string, unknown>).fieldErrors as Record<
              string,
              string[]
            >)
          : undefined;

      return {
        success: false,
        error: message,
        fieldErrors,
        metadata: { executionTimeMs: performance.now() - start },
      };
    }
  };
}
