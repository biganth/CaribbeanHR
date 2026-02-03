import { z } from "zod";

/** Reusable UUID validator */
const uuidSchema = z.string().uuid();

/** Supported field types (all except multi_select) */
export const FIELD_TYPES = [
  "text",
  "number",
  "date",
  "boolean",
  "select",
  "url",
  "email",
  "phone",
] as const;

export type FieldType = (typeof FIELD_TYPES)[number];

/** Labels for each field type (used in UI) */
export const FIELD_TYPE_LABELS: Record<FieldType, string> = {
  text: "Text",
  number: "Number",
  date: "Date",
  boolean: "Yes / No",
  select: "Dropdown",
  url: "URL",
  email: "Email",
  phone: "Phone",
};

/** Entity types that custom fields can apply to */
export const ENTITY_TYPES = ["employees", "departments", "locations"] as const;

export type EntityType = (typeof ENTITY_TYPES)[number];

export const ENTITY_TYPE_LABELS: Record<EntityType, string> = {
  employees: "Employees",
  departments: "Departments",
  locations: "Locations",
};

// ---------------------------------------------------------------------------
// Create Custom Field Definition
// ---------------------------------------------------------------------------

export const createCustomFieldSchema = z
  .object({
    fieldName: z.string().min(1, "Name is required").max(255),
    fieldKey: z
      .string()
      .min(1, "Key is required")
      .max(100)
      .regex(
        /^[a-z][a-z0-9_]*$/,
        "Key must start with a letter and contain only lowercase letters, numbers, and underscores",
      ),
    fieldType: z.enum(FIELD_TYPES),
    options: z.array(z.string().min(1)).nullish(),
    isRequired: z.boolean().default(false),
    appliesTo: z.enum(ENTITY_TYPES).default("employees"),
    displayOrder: z.number().int().min(0).default(0),
    isActive: z.boolean().default(true),
  })
  .refine(
    (data) => {
      if (data.fieldType === "select") {
        return data.options && data.options.length >= 1;
      }
      return true;
    },
    {
      message: "Dropdown fields require at least one option",
      path: ["options"],
    },
  );

export type CreateCustomFieldInput = z.infer<typeof createCustomFieldSchema>;

// ---------------------------------------------------------------------------
// Update Custom Field Definition
// ---------------------------------------------------------------------------

export const updateCustomFieldSchema = z
  .object({
    id: uuidSchema,
    fieldName: z.string().min(1).max(255).optional(),
    fieldType: z.enum(FIELD_TYPES).optional(),
    options: z.array(z.string().min(1)).nullish(),
    isRequired: z.boolean().optional(),
    appliesTo: z.enum(ENTITY_TYPES).optional(),
    displayOrder: z.number().int().min(0).optional(),
    isActive: z.boolean().optional(),
  })
  .refine(
    (data) => {
      if (data.fieldType === "select") {
        return data.options && data.options.length >= 1;
      }
      return true;
    },
    {
      message: "Dropdown fields require at least one option",
      path: ["options"],
    },
  );

export type UpdateCustomFieldInput = z.infer<typeof updateCustomFieldSchema>;

// ---------------------------------------------------------------------------
// Delete Custom Field Definition
// ---------------------------------------------------------------------------

export const deleteCustomFieldSchema = z.object({
  id: uuidSchema,
});

export type DeleteCustomFieldInput = z.infer<typeof deleteCustomFieldSchema>;

// ---------------------------------------------------------------------------
// List Custom Field Definitions
// ---------------------------------------------------------------------------

export const listCustomFieldsSchema = z.object({
  limit: z.number().int().min(1).max(100).default(50),
  offset: z.number().int().min(0).default(0),
  appliesTo: z.enum(ENTITY_TYPES).nullish(),
  isActive: z.boolean().nullish(),
  search: z.string().max(255).nullish(),
  sortBy: z.enum(["fieldName", "fieldType", "displayOrder", "createdAt"]).default("displayOrder"),
  sortOrder: z.enum(["asc", "desc"]).default("asc"),
});

export type ListCustomFieldsInput = z.infer<typeof listCustomFieldsSchema>;

// ---------------------------------------------------------------------------
// Get Custom Field Values (for an entity)
// ---------------------------------------------------------------------------

export const getCustomFieldValuesSchema = z.object({
  entityType: z.enum(ENTITY_TYPES),
  entityId: uuidSchema,
});

export type GetCustomFieldValuesInput = z.infer<typeof getCustomFieldValuesSchema>;

// ---------------------------------------------------------------------------
// Save Custom Field Values (for an entity)
// ---------------------------------------------------------------------------

export const saveCustomFieldValuesSchema = z.object({
  entityType: z.enum(ENTITY_TYPES),
  entityId: uuidSchema,
  values: z.record(
    z.string().uuid(),
    z.union([z.string(), z.number(), z.boolean(), z.null()]),
  ),
});

export type SaveCustomFieldValuesInput = z.infer<typeof saveCustomFieldValuesSchema>;
