import { z } from "zod";

/** Reusable UUID validator */
const uuidSchema = z.string().uuid();

/** Optional UUID (nullable FK) */
const optionalUuid = z.string().uuid().nullish();

// ---------------------------------------------------------------------------
// Create Division
// ---------------------------------------------------------------------------

export const createDivisionSchema = z.object({
  name: z.string().min(1).max(255),
  code: z.string().min(1).max(50),
  description: z.string().nullish(),
  divisionHeadId: optionalUuid,
  isActive: z.boolean().default(true),
});

export type CreateDivisionInput = z.infer<typeof createDivisionSchema>;

// ---------------------------------------------------------------------------
// Update Division
// ---------------------------------------------------------------------------

export const updateDivisionSchema = createDivisionSchema.partial().extend({
  id: uuidSchema,
});

export type UpdateDivisionInput = z.infer<typeof updateDivisionSchema>;

// ---------------------------------------------------------------------------
// Get Division
// ---------------------------------------------------------------------------

export const getDivisionSchema = z.object({
  id: uuidSchema,
});

export type GetDivisionInput = z.infer<typeof getDivisionSchema>;

// ---------------------------------------------------------------------------
// Delete Division (soft delete)
// ---------------------------------------------------------------------------

export const deleteDivisionSchema = z.object({
  id: uuidSchema,
});

export type DeleteDivisionInput = z.infer<typeof deleteDivisionSchema>;

// ---------------------------------------------------------------------------
// List Divisions (pagination + filters)
// ---------------------------------------------------------------------------

export const listDivisionsSchema = z.object({
  // Pagination
  limit: z.number().int().min(1).max(100).default(50),
  offset: z.number().int().min(0).default(0),

  // Search (name or code)
  search: z.string().max(255).nullish(),

  // Filters
  isActive: z.boolean().nullish(),

  // Sorting
  sortBy: z.enum(["name", "code", "createdAt"]).default("name"),
  sortOrder: z.enum(["asc", "desc"]).default("asc"),
});

export type ListDivisionsInput = z.infer<typeof listDivisionsSchema>;
