import { vi } from "vitest";
import type { AuthContext } from "@poultry-pro/auth";

export type AuthMode = "success" | "unauthorized" | "forbidden";

export interface MockAuthOptions {
  userId?: string;
  email?: string;
  orgId?: string;
  employeeId?: string;
  role?: string;
  permissions?: string[];
  userMetadata?: Record<string, unknown>;
}

const defaults: MockAuthOptions = {
  userId: "user-123",
  email: "test@example.com",
  orgId: "org-456",
  employeeId: "emp-789",
  role: "employee",
  userMetadata: { full_name: "Test User" },
};

/**
 * Create a mock `withAuth` function and an `authMode` control object.
 *
 * - Set `authMode.current = "unauthorized"` to simulate no session
 * - Set `authMode.current = "forbidden"` to simulate missing permission
 * - Set `authMode.current = "success"` (default) for authenticated calls
 *
 * The `fakeCtx` is exposed so tests can reference user/org IDs.
 */
export function createMockAuth(options?: MockAuthOptions) {
  const opts = { ...defaults, ...options };

  const authMode = { current: "success" as AuthMode };

  const fakeCtx: AuthContext = {
    userId: opts.userId!,
    email: opts.email!,
    orgId: opts.orgId!,
    employeeId: opts.employeeId!,
    role: opts.role!,
    userMetadata: opts.userMetadata ?? { full_name: "Test User" },
  };

  const mockWithAuth = vi.fn(
    <TIn, TOut>(
      action: (input: TIn, ctx: AuthContext) => Promise<TOut>,
      _options?: { permission?: string },
    ) => {
      return async (input: TIn) => {
        const start = performance.now();

        if (authMode.current === "unauthorized") {
          return {
            success: false as const,
            error: "Unauthorized",
            metadata: { executionTimeMs: performance.now() - start },
          };
        }
        if (authMode.current === "forbidden") {
          return {
            success: false as const,
            error: "Forbidden",
            metadata: { executionTimeMs: performance.now() - start },
          };
        }

        try {
          const data = await action(input, fakeCtx);
          return {
            success: true as const,
            data,
            metadata: { executionTimeMs: performance.now() - start },
          };
        } catch (err) {
          const message =
            err instanceof Error
              ? err.message
              : "An unexpected error occurred";
          return {
            success: false as const,
            error: message,
            metadata: { executionTimeMs: performance.now() - start },
          };
        }
      };
    },
  );

  const mockRevalidatePath = vi.fn();

  return { mockWithAuth, mockRevalidatePath, authMode, fakeCtx };
}
