import type { ZodSchema } from "zod";
import { withAuth, type AuthContext } from "@poultry-pro/auth";
import type { ActionState } from "@poultry-pro/types";
import { revalidatePath } from "next/cache";

/**
 * Options for createAction / createFormAction.
 */
export interface CreateActionOptions {
  /** Permission string to check, e.g. "hr_employees.create" */
  permission?: string;
  /** Path to revalidate after successful mutation */
  revalidatePath?: string;
}

/**
 * Create a Server Action that validates input with a Zod schema,
 * then delegates to withAuth for authentication and permission checks.
 *
 * Flow: validate input (Zod) → withAuth (session + permission) → execute → revalidate
 *
 * Unlike raw withAuth where you manually safeParse inside the callback,
 * createAction validates BEFORE hitting the auth layer — so invalid input
 * is rejected immediately without wasting a DB round-trip for auth.
 *
 * Usage:
 * ```ts
 * export const createEmployee = createAction(
 *   createEmployeeSchema,
 *   async (input, ctx) => {
 *     // input is already validated and typed
 *     return await db.insert(employees).values({ ...input, orgId: ctx.orgId });
 *   },
 *   { permission: "hr_employees.create", revalidatePath: "/employees" },
 * );
 * ```
 */
export function createAction<TInput, TOutput>(
  schema: ZodSchema<TInput>,
  action: (input: TInput, ctx: AuthContext) => Promise<TOutput>,
  options?: CreateActionOptions,
): (input: TInput) => Promise<ActionState<TOutput>> {
  const wrapped = withAuth<TInput, TOutput>(
    async (input, ctx) => {
      const result = await action(input, ctx);

      if (options?.revalidatePath) {
        revalidatePath(options.revalidatePath);
      }

      return result;
    },
    { permission: options?.permission },
  );

  return async (input: TInput): Promise<ActionState<TOutput>> => {
    const start = performance.now();

    // Validate input before hitting auth
    const parsed = schema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: "Validation failed",
        fieldErrors: parsed.error.flatten().fieldErrors as Record<
          string,
          string[]
        >,
        metadata: { executionTimeMs: performance.now() - start },
      };
    }

    return wrapped(parsed.data);
  };
}

/**
 * Create a Server Action that accepts FormData, validates it with a Zod schema,
 * then delegates to withAuth for authentication and permission checks.
 *
 * FormData keys are extracted into a plain object and passed to Zod for validation.
 * Multi-value fields (multiple inputs with same name) are collected as arrays.
 *
 * Usage:
 * ```ts
 * export const createEmployee = createFormAction(
 *   createEmployeeSchema,
 *   async (input, ctx) => {
 *     return await db.insert(employees).values({ ...input, orgId: ctx.orgId });
 *   },
 *   { permission: "hr_employees.create" },
 * );
 * ```
 */
export function createFormAction<TInput, TOutput>(
  schema: ZodSchema<TInput>,
  action: (input: TInput, ctx: AuthContext) => Promise<TOutput>,
  options?: CreateActionOptions,
): (formData: FormData) => Promise<ActionState<TOutput>> {
  const innerAction = createAction(schema, action, options);

  return async (formData: FormData): Promise<ActionState<TOutput>> => {
    // Convert FormData to a plain object
    // Group multiple values for the same key into arrays
    const raw: Record<string, unknown> = {};

    for (const [key, value] of formData.entries()) {
      const existing = raw[key];
      if (existing !== undefined) {
        // Multiple values for same key — collect as array
        if (Array.isArray(existing)) {
          existing.push(value);
        } else {
          raw[key] = [existing, value];
        }
      } else {
        raw[key] = value;
      }
    }

    return innerAction(raw as TInput);
  };
}
