import { z } from "zod";

/** Reusable UUID validator */
const uuidSchema = z.string().uuid();

/** Optional UUID (nullable FK) */
const optionalUuid = z.string().uuid().nullish();

// ---------------------------------------------------------------------------
// Create Department
// ---------------------------------------------------------------------------

export const createDepartmentSchema = z.object({
  name: z.string().min(1).max(255),
  code: z.string().min(1).max(50),
  description: z.string().nullish(),
  parentId: optionalUuid,
  departmentHeadId: optionalUuid,
  costCenter: z.string().max(50).nullish(),
  isActive: z.boolean().default(true),
});

export type CreateDepartmentInput = z.infer<typeof createDepartmentSchema>;

// ---------------------------------------------------------------------------
// Update Department
// ---------------------------------------------------------------------------

export const updateDepartmentSchema = createDepartmentSchema.partial().extend({
  id: uuidSchema,
});

export type UpdateDepartmentInput = z.infer<typeof updateDepartmentSchema>;

// ---------------------------------------------------------------------------
// Get Department
// ---------------------------------------------------------------------------

export const getDepartmentSchema = z.object({
  id: uuidSchema,
});

export type GetDepartmentInput = z.infer<typeof getDepartmentSchema>;

// ---------------------------------------------------------------------------
// Delete Department (soft delete)
// ---------------------------------------------------------------------------

export const deleteDepartmentSchema = z.object({
  id: uuidSchema,
});

export type DeleteDepartmentInput = z.infer<typeof deleteDepartmentSchema>;

// ---------------------------------------------------------------------------
// List Departments (pagination + filters)
// ---------------------------------------------------------------------------

export const listDepartmentsSchema = z.object({
  // Pagination
  limit: z.number().int().min(1).max(100).default(50),
  offset: z.number().int().min(0).default(0),

  // Search (name or code)
  search: z.string().max(255).nullish(),

  // Filters
  parentId: optionalUuid,
  isActive: z.boolean().nullish(),

  // Sorting
  sortBy: z.enum(["name", "code", "createdAt"]).default("name"),
  sortOrder: z.enum(["asc", "desc"]).default("asc"),
});

export type ListDepartmentsInput = z.infer<typeof listDepartmentsSchema>;

// ---------------------------------------------------------------------------
// Get Department Tree
// ---------------------------------------------------------------------------

export const getDepartmentTreeSchema = z.object({
  /** Optional root department ID — if omitted, returns the full tree */
  rootId: optionalUuid,
});

export type GetDepartmentTreeInput = z.infer<typeof getDepartmentTreeSchema>;
