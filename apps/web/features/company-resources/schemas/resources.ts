import { z } from "zod";

// ---------------------------------------------------------------------------
// Enum values matching Drizzle pgEnum definitions
// ---------------------------------------------------------------------------

export const resourceCategoryValues = [
  "policy",
  "benefit",
  "form",
  "training",
  "tool",
  "contact",
  "other",
] as const;

export const resourceVisibilityValues = ["all", "department", "role"] as const;

// ---------------------------------------------------------------------------
// Human-readable labels
// ---------------------------------------------------------------------------

export const CATEGORY_LABELS: Record<string, string> = {
  policy: "Policy",
  benefit: "Benefit",
  form: "Form",
  training: "Training",
  tool: "Tool",
  contact: "Contact",
  other: "Other",
};

export const VISIBILITY_LABELS: Record<string, string> = {
  all: "All Employees",
  department: "Specific Departments",
  role: "Specific Roles",
};

export const CATEGORY_ICONS: Record<string, string> = {
  policy: "FileText",
  benefit: "Heart",
  form: "ClipboardList",
  training: "GraduationCap",
  tool: "Wrench",
  contact: "Phone",
  other: "MoreHorizontal",
};

// ---------------------------------------------------------------------------
// Reusable validators
// ---------------------------------------------------------------------------

const uuidSchema = z.string().uuid();

// ---------------------------------------------------------------------------
// Action schemas
// ---------------------------------------------------------------------------

export const listResourcesSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).optional().default(50),
  offset: z.coerce.number().int().min(0).optional().default(0),
  category: z.enum(resourceCategoryValues).optional(),
  search: z.string().max(255).optional().nullable(),
  isActive: z.boolean().optional(),
});

export const listPortalResourcesSchema = z.object({
  category: z.enum(resourceCategoryValues).optional(),
});

export const getResourceSchema = z.object({
  id: uuidSchema,
});

export const createResourceSchema = z.object({
  title: z.string().min(1, "Title is required").max(255),
  description: z.string().max(1000).optional().nullable(),
  url: z.string().url("Must be a valid URL").max(2000).optional().nullable(),
  category: z.enum(resourceCategoryValues),
  icon: z.string().max(100).optional().nullable(),
  visibility: z.enum(resourceVisibilityValues).default("all"),
  visibleToDepartments: z.array(uuidSchema).optional().default([]),
  visibleToRoles: z.array(z.string()).optional().default([]),
  displayOrder: z.coerce.number().int().min(0).default(0),
  isFeatured: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

export const updateResourceSchema = z.object({
  id: uuidSchema,
  title: z.string().min(1).max(255).optional(),
  description: z.string().max(1000).optional().nullable(),
  url: z.string().url("Must be a valid URL").max(2000).optional().nullable(),
  category: z.enum(resourceCategoryValues).optional(),
  icon: z.string().max(100).optional().nullable(),
  visibility: z.enum(resourceVisibilityValues).optional(),
  visibleToDepartments: z.array(uuidSchema).optional(),
  visibleToRoles: z.array(z.string()).optional(),
  displayOrder: z.coerce.number().int().min(0).optional(),
  isFeatured: z.boolean().optional(),
  isActive: z.boolean().optional(),
});

export const deleteResourceSchema = z.object({
  id: uuidSchema,
});
