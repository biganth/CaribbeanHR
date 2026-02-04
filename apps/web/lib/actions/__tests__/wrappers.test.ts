import { describe, it, expect, beforeEach, vi } from "vitest";
import { z } from "zod";
import type { AuthContext } from "@poultry-pro/auth";
import type { ActionState } from "@poultry-pro/types";

// --- Hoisted mocks ---------------------------------------------------

const { mockWithAuth, mockRevalidatePath } = vi.hoisted(() => {
  const mockRevalidatePath = vi.fn();

  // Mock withAuth that simulates the real auth flow:
  // - Can be configured to return auth errors or succeed
  const mockWithAuth = vi.fn();

  return { mockWithAuth, mockRevalidatePath };
});

// --- vi.mock calls ---------------------------------------------------

vi.mock("@poultry-pro/auth", () => ({
  withAuth: mockWithAuth,
}));

vi.mock("next/cache", () => ({
  revalidatePath: (...args: unknown[]) => mockRevalidatePath(...args),
}));

// --- Import after mocks ---------------------------------------------
import { createAction, createFormAction } from "../wrappers";

// --- Helpers ---------------------------------------------------------

const fakeCtx: AuthContext = {
  userId: "user-123",
  email: "test@example.com",
  orgId: "org-456",
  employeeId: "emp-789",
  role: "employee",
  userMetadata: { full_name: "Test User" },
};

const testSchema = z.object({
  name: z.string().min(1),
  age: z.number().int().positive(),
});

type TestInput = z.infer<typeof testSchema>;

/**
 * Configure mockWithAuth to simulate different auth outcomes.
 *
 * When "success", withAuth passes through to the wrapped action with fakeCtx.
 * When "unauthorized" or "forbidden", withAuth short-circuits and returns an error.
 */
function setupWithAuth(
  mode: "success" | "unauthorized" | "forbidden" = "success",
) {
  mockWithAuth.mockImplementation(
    <TIn, TOut>(
      action: (input: TIn, ctx: AuthContext) => Promise<TOut>,
      _options?: { permission?: string },
    ) => {
      return async (input: TIn): Promise<ActionState<TOut>> => {
        const start = performance.now();

        if (mode === "unauthorized") {
          return {
            success: false,
            error: "Unauthorized",
            metadata: { executionTimeMs: performance.now() - start },
          };
        }
        if (mode === "forbidden") {
          return {
            success: false,
            error: "Forbidden",
            metadata: { executionTimeMs: performance.now() - start },
          };
        }

        try {
          const data = await action(input, fakeCtx);
          return {
            success: true,
            data,
            metadata: { executionTimeMs: performance.now() - start },
          };
        } catch (err) {
          const message =
            err instanceof Error ? err.message : "An unexpected error occurred";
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
    },
  );
}

// --- Tests: createAction ---------------------------------------------

describe("createAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setupWithAuth("success");
  });

  it("returns fieldErrors when Zod validation fails", async () => {
    const action = vi.fn();
    const wrapped = createAction(testSchema, action);

    const result = await wrapped({ name: "", age: -1 } as TestInput);

    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
    expect(result.fieldErrors).toBeDefined();
    expect(result.fieldErrors?.name).toBeDefined();
    expect(result.fieldErrors?.age).toBeDefined();
    expect(result.metadata?.executionTimeMs).toBeGreaterThanOrEqual(0);
    // Action callback should NOT have been invoked
    expect(action).not.toHaveBeenCalled();
  });

  it("rejects validation before reaching withAuth", async () => {
    const action = vi.fn();
    const wrapped = createAction(testSchema, action);

    await wrapped({ name: "", age: -1 } as TestInput);

    // withAuth was called during createAction setup, but the returned
    // function was never invoked (validation short-circuited)
    // The inner withAuth-wrapped function should not have been called
    expect(action).not.toHaveBeenCalled();
  });

  it("returns Unauthorized when auth check fails", async () => {
    setupWithAuth("unauthorized");

    const action = vi.fn(async () => "should not run");
    const wrapped = createAction(testSchema, action);

    const result = await wrapped({ name: "Alice", age: 30 });

    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
    expect(action).not.toHaveBeenCalled();
  });

  it("returns Forbidden when permission check fails", async () => {
    setupWithAuth("forbidden");

    const action = vi.fn(async () => "nope");
    const wrapped = createAction(testSchema, action, {
      permission: "hr_employees.create",
    });

    const result = await wrapped({ name: "Alice", age: 30 });

    expect(result.success).toBe(false);
    expect(result.error).toBe("Forbidden");
    expect(action).not.toHaveBeenCalled();
  });

  it("passes permission option through to withAuth", () => {
    const action = vi.fn(async () => "ok");
    createAction(testSchema, action, { permission: "hr_employees.create" });

    expect(mockWithAuth).toHaveBeenCalledWith(
      expect.any(Function),
      { permission: "hr_employees.create" },
    );
  });

  it("calls action with validated input and AuthContext on success", async () => {
    const action = vi.fn(async (input: TestInput, ctx: AuthContext) => ({
      greeting: `Hello ${input.name}, you are ${input.age}`,
      orgId: ctx.orgId,
    }));
    const wrapped = createAction(testSchema, action);

    const result = await wrapped({ name: "Alice", age: 30 });

    expect(result.success).toBe(true);
    expect(result.data).toEqual({
      greeting: "Hello Alice, you are 30",
      orgId: "org-456",
    });
    expect(action).toHaveBeenCalledOnce();
  });

  it("tracks execution time in metadata", async () => {
    const action = vi.fn(async () => "ok");
    const wrapped = createAction(testSchema, action);

    const result = await wrapped({ name: "Bob", age: 25 });

    expect(result.metadata).toBeDefined();
    expect(typeof result.metadata?.executionTimeMs).toBe("number");
  });

  it("revalidates path after successful mutation", async () => {
    const action = vi.fn(async () => "created");
    const wrapped = createAction(testSchema, action, {
      revalidatePath: "/employees",
    });

    const result = await wrapped({ name: "Carol", age: 28 });

    expect(result.success).toBe(true);
    expect(mockRevalidatePath).toHaveBeenCalledWith("/employees");
  });

  it("does NOT revalidate path when action fails", async () => {
    const action = vi.fn(async () => {
      throw new Error("DB error");
    });
    const wrapped = createAction(testSchema, action, {
      revalidatePath: "/employees",
    });

    const result = await wrapped({ name: "Dave", age: 35 });

    expect(result.success).toBe(false);
    expect(mockRevalidatePath).not.toHaveBeenCalled();
  });

  it("catches action errors and returns ActionState", async () => {
    const action = vi.fn(async () => {
      throw new Error("Something broke");
    });
    const wrapped = createAction(testSchema, action);

    const result = await wrapped({ name: "Eve", age: 22 });

    expect(result.success).toBe(false);
    expect(result.error).toBe("Something broke");
  });

  it("passes validated data (with defaults applied) to the action", async () => {
    const schemaWithDefaults = z.object({
      name: z.string(),
      role: z.string().default("viewer"),
    });

    const action = vi.fn(async (input) => input);
    const wrapped = createAction(schemaWithDefaults, action);

    const result = await wrapped({
      name: "Frank",
    } as { name: string; role: string });

    expect(result.success).toBe(true);
    expect(result.data).toEqual({ name: "Frank", role: "viewer" });
  });
});

// --- Tests: createFormAction -----------------------------------------

describe("createFormAction", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setupWithAuth("success");
  });

  const formSchema = z.object({
    firstName: z.string().min(1),
    lastName: z.string().min(1),
  });

  it("parses FormData and validates with schema", async () => {
    const action = vi.fn(
      async (input) => `${input.firstName} ${input.lastName}`,
    );
    const wrapped = createFormAction(formSchema, action);

    const fd = new FormData();
    fd.append("firstName", "Alice");
    fd.append("lastName", "Smith");

    const result = await wrapped(fd);

    expect(result.success).toBe(true);
    expect(result.data).toBe("Alice Smith");
  });

  it("returns fieldErrors when FormData fails validation", async () => {
    const action = vi.fn();
    const wrapped = createFormAction(formSchema, action);

    const fd = new FormData();
    fd.append("firstName", "");
    // missing lastName

    const result = await wrapped(fd);

    expect(result.success).toBe(false);
    expect(result.error).toBe("Validation failed");
    expect(result.fieldErrors).toBeDefined();
    expect(action).not.toHaveBeenCalled();
  });

  it("collects multiple values for same key into array", async () => {
    const tagsSchema = z.object({
      name: z.string(),
      tags: z.array(z.string()),
    });

    const action = vi.fn(async (input) => input);
    const wrapped = createFormAction(tagsSchema, action);

    const fd = new FormData();
    fd.append("name", "Project");
    fd.append("tags", "urgent");
    fd.append("tags", "hr");

    const result = await wrapped(fd);

    expect(result.success).toBe(true);
    expect(result.data).toEqual({
      name: "Project",
      tags: ["urgent", "hr"],
    });
  });

  it("returns Unauthorized for FormData action when no session", async () => {
    setupWithAuth("unauthorized");

    const action = vi.fn(async () => "nope");
    const wrapped = createFormAction(formSchema, action);

    const fd = new FormData();
    fd.append("firstName", "Alice");
    fd.append("lastName", "Smith");

    const result = await wrapped(fd);

    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
  });
});
