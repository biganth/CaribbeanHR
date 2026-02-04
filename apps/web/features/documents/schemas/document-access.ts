import { z } from "zod";

// ---------------------------------------------------------------------------
// Enum values matching Drizzle pgEnum definitions
// ---------------------------------------------------------------------------

export const documentAccessTypeValues = [
  "view",
  "download",
  "edit",
  "manage",
] as const;

export const documentAccessGranteeTypeValues = [
  "employee",
  "department",
  "role",
] as const;

export const documentAccessActionValues = [
  "viewed",
  "downloaded",
  "printed",
  "shared",
] as const;

// ---------------------------------------------------------------------------
// Human-readable labels
// ---------------------------------------------------------------------------

export const ACCESS_TYPE_LABELS: Record<string, string> = {
  view: "View",
  download: "Download",
  edit: "Edit",
  manage: "Manage",
};

export const GRANTEE_TYPE_LABELS: Record<string, string> = {
  employee: "Employee",
  department: "Department",
  role: "Role",
};

// ---------------------------------------------------------------------------
// Access type hierarchy — manage > edit > download > view
// Higher numeric value = more access
// ---------------------------------------------------------------------------

export const ACCESS_TYPE_LEVEL: Record<string, number> = {
  view: 1,
  download: 2,
  edit: 3,
  manage: 4,
};

// ---------------------------------------------------------------------------
// Reusable validators
// ---------------------------------------------------------------------------

const uuidSchema = z.string().uuid();

// ---------------------------------------------------------------------------
// Action schemas
// ---------------------------------------------------------------------------

/** Check if an employee has access to a document */
export const checkDocumentAccessSchema = z.object({
  documentId: uuidSchema,
  accessType: z.enum(documentAccessTypeValues).optional().default("view"),
});

export type CheckDocumentAccessInput = z.infer<
  typeof checkDocumentAccessSchema
>;

/** Grant access to a document */
export const grantDocumentAccessSchema = z
  .object({
    documentId: uuidSchema,
    granteeType: z.enum(documentAccessGranteeTypeValues),
    granteeEmployeeId: uuidSchema.optional().nullable(),
    granteeDepartmentId: uuidSchema.optional().nullable(),
    granteeRole: z.string().max(50).optional().nullable(),
    accessType: z.enum(documentAccessTypeValues).optional().default("view"),
    expiresAt: z.string().datetime().optional().nullable(),
  })
  .refine(
    (data) => {
      if (data.granteeType === "employee") return !!data.granteeEmployeeId;
      if (data.granteeType === "department") return !!data.granteeDepartmentId;
      if (data.granteeType === "role") return !!data.granteeRole;
      return false;
    },
    {
      message:
        "Must provide the matching grantee ID/role for the selected grantee type",
    },
  );

export type GrantDocumentAccessInput = z.infer<
  typeof grantDocumentAccessSchema
>;

/** Revoke a specific access grant */
export const revokeDocumentAccessSchema = z.object({
  id: uuidSchema,
});

export type RevokeDocumentAccessInput = z.infer<
  typeof revokeDocumentAccessSchema
>;

/** List access grants for a document */
export const listDocumentAccessGrantsSchema = z.object({
  documentId: uuidSchema,
});

export type ListDocumentAccessGrantsInput = z.infer<
  typeof listDocumentAccessGrantsSchema
>;

/** Get access log for a document */
export const getDocumentAccessLogSchema = z.object({
  documentId: uuidSchema,
  limit: z.coerce.number().int().min(1).max(100).optional().default(50),
  offset: z.coerce.number().int().min(0).optional().default(0),
});

export type GetDocumentAccessLogInput = z.infer<
  typeof getDocumentAccessLogSchema
>;
