import { z } from "zod";

// ---------------------------------------------------------------------------
// Enum values matching Drizzle pgEnum definitions
// ---------------------------------------------------------------------------

export const documentTemplateStatusValues = [
  "draft",
  "active",
  "archived",
] as const;

// ---------------------------------------------------------------------------
// Human-readable labels
// ---------------------------------------------------------------------------

export const TEMPLATE_STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  active: "Active",
  archived: "Archived",
};

// ---------------------------------------------------------------------------
// Placeholder schema
// ---------------------------------------------------------------------------

export const placeholderSchema = z.object({
  key: z.string().min(1),
  label: z.string().min(1),
  type: z.enum(["text", "date", "number", "email"]).default("text"),
});

export type PlaceholderDef = z.infer<typeof placeholderSchema>;

// ---------------------------------------------------------------------------
// CRUD schemas
// ---------------------------------------------------------------------------

export const listTemplatesSchema = z.object({
  status: z.enum(documentTemplateStatusValues).optional(),
  categoryId: z.string().uuid().optional(),
  search: z.string().optional(),
  limit: z.number().int().min(1).max(100).default(50),
  offset: z.number().int().min(0).default(0),
});

export const getTemplateSchema = z.object({
  id: z.string().uuid(),
});

export const createTemplateSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().optional(),
  content: z.string().min(1),
  placeholders: z.array(placeholderSchema).optional(),
  categoryId: z.string().uuid().optional().nullable(),
  status: z.enum(documentTemplateStatusValues).default("draft"),
});

export const updateTemplateSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(255).optional(),
  description: z.string().optional().nullable(),
  content: z.string().min(1).optional(),
  placeholders: z.array(placeholderSchema).optional().nullable(),
  categoryId: z.string().uuid().optional().nullable(),
  status: z.enum(documentTemplateStatusValues).optional(),
  isActive: z.boolean().optional(),
});

export const deleteTemplateSchema = z.object({
  id: z.string().uuid(),
});

// ---------------------------------------------------------------------------
// Generate document from template
// ---------------------------------------------------------------------------

export const generateFromTemplateSchema = z.object({
  templateId: z.string().uuid(),
  /** Key-value map of placeholder values */
  placeholderValues: z.record(z.string(), z.string()),
  /** Optional title override for the generated document */
  title: z.string().min(1).max(255).optional(),
  /** Optional category for the generated document */
  categoryId: z.string().uuid().optional().nullable(),
  /** Optional owner employee for the generated document */
  ownerEmployeeId: z.string().uuid().optional().nullable(),
});
