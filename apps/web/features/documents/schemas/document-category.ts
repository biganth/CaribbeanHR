import { z } from "zod";

// ---------------------------------------------------------------------------
// Enum values matching Drizzle pgEnum definitions
// ---------------------------------------------------------------------------

export const documentCategoryVisibilityValues = [
  "all_employees",
  "managers",
  "hr_only",
  "admin_only",
] as const;

// ---------------------------------------------------------------------------
// Human-readable labels
// ---------------------------------------------------------------------------

export const CATEGORY_VISIBILITY_LABELS: Record<string, string> = {
  all_employees: "All Employees",
  managers: "Managers",
  hr_only: "HR Only",
  admin_only: "Admin Only",
};

// ---------------------------------------------------------------------------
// Reusable validators
// ---------------------------------------------------------------------------

const uuidSchema = z.string().uuid();

// ---------------------------------------------------------------------------
// Action schemas
// ---------------------------------------------------------------------------

export const listDocumentCategoriesSchema = z.object({
  includeInactive: z.boolean().optional().default(false),
});

export type ListDocumentCategoriesInput = z.infer<
  typeof listDocumentCategoriesSchema
>;

export const createDocumentCategorySchema = z.object({
  name: z.string().min(1, "Name is required").max(255),
  description: z.string().max(2000).optional().nullable(),
  slug: z.string().min(1, "Slug is required").max(255),
  parentId: uuidSchema.optional().nullable(),
  visibility: z
    .enum(documentCategoryVisibilityValues)
    .optional()
    .default("all_employees"),
  sortOrder: z.coerce.number().int().min(0).optional().default(0),
  icon: z.string().max(100).optional().nullable(),
});

export type CreateDocumentCategoryInput = z.infer<
  typeof createDocumentCategorySchema
>;

export const updateDocumentCategorySchema = z.object({
  id: uuidSchema,
  name: z.string().min(1).max(255).optional(),
  description: z.string().max(2000).optional().nullable(),
  slug: z.string().min(1).max(255).optional(),
  parentId: uuidSchema.optional().nullable(),
  visibility: z.enum(documentCategoryVisibilityValues).optional(),
  sortOrder: z.coerce.number().int().min(0).optional(),
  icon: z.string().max(100).optional().nullable(),
  isActive: z.boolean().optional(),
});

export type UpdateDocumentCategoryInput = z.infer<
  typeof updateDocumentCategorySchema
>;

export const deleteDocumentCategorySchema = z.object({
  id: uuidSchema,
});

export type DeleteDocumentCategoryInput = z.infer<
  typeof deleteDocumentCategorySchema
>;
