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

      // 3. Check permission if specified
      if (options?.permission) {
        // Import db lazily to avoid circular dependency issues at module load time.
        // The db module is only needed when permission checks are requested.
        const { db } = (await import("@poultry-pro/db")) as { db: Database };
        const allowed = await hasPermission(db, user.id, options.permission);

        if (!allowed) {
          return {
            success: false,
            error: "Forbidden",
            metadata: { executionTimeMs: performance.now() - start },
          };
        }
      }

      // 4. Build context and call the wrapped action
      const ctx: AuthContext = {
        userId: user.id,
        email: user.email ?? "",
        userMetadata: (user.user_metadata ?? {}) as Record<string, unknown>,
      };

      const data = await action(input, ctx);

      return {
        success: true,
        data,
        metadata: { executionTimeMs: performance.now() - start },
      };
    } catch (err) {
      // 5. Never throw to the client — always return ActionState
      const message =
        err instanceof Error ? err.message : "An unexpected error occurred";

      return {
        success: false,
        error: message,
        metadata: { executionTimeMs: performance.now() - start },
      };
    }
  };
}
