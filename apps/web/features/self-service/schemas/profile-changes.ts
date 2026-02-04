import { z } from "zod";

// ---------------------------------------------------------------------------
// Field categorization for profile edit permissions
// ---------------------------------------------------------------------------

/** Fields employees can update directly without HR approval */
export const SELF_EDITABLE_FIELDS = [
  "personalPhone",
  "mobilePhone",
  "personalEmail",
  "emergencyContactName",
  "emergencyContactRelationship",
  "emergencyContactPhone",
] as const;

/** Fields that require a change request (HR approval) */
export const REQUEST_REQUIRED_FIELDS = [
  "firstName",
  "middleName",
  "lastName",
  "preferredName",
  "maritalStatus",
] as const;

/** Fields only HR can edit — employees cannot even request changes */
export const HR_ONLY_FIELDS = [
  "salaryAmount",
  "salaryCurrency",
  "payFrequency",
  "payType",
  "jobTitleId",
  "departmentId",
  "divisionId",
  "locationId",
  "reportsTo",
  "employmentStatus",
  "employmentType",
  "hireDate",
  "terminationDate",
  "employeeNumber",
  "workEmail",
] as const;

export type SelfEditableField = (typeof SELF_EDITABLE_FIELDS)[number];
export type RequestRequiredField = (typeof REQUEST_REQUIRED_FIELDS)[number];

// ---------------------------------------------------------------------------
// Schemas
// ---------------------------------------------------------------------------

/** Update self-editable fields (direct save) */
export const updateOwnProfileSchema = z.object({
  personalPhone: z.string().max(50).nullable().optional(),
  mobilePhone: z.string().max(50).nullable().optional(),
  personalEmail: z.string().email().max(255).nullable().optional(),
  emergencyContactName: z.string().max(255).nullable().optional(),
  emergencyContactRelationship: z.string().max(100).nullable().optional(),
  emergencyContactPhone: z.string().max(50).nullable().optional(),
});

/** Submit a change request for restricted fields */
export const submitChangeRequestSchema = z.object({
  fieldName: z.enum([...REQUEST_REQUIRED_FIELDS]),
  requestedValue: z.string().min(1, "Requested value is required"),
  reason: z.string().max(1000).optional(),
});

/** List change requests (employee view — their own) */
export const listMyChangeRequestsSchema = z.object({
  status: z
    .enum(["pending", "approved", "denied", "cancelled"])
    .optional(),
  limit: z.number().int().min(1).max(100).default(20),
  offset: z.number().int().min(0).default(0),
});

/** List change requests (HR view — all pending) */
export const listPendingChangeRequestsSchema = z.object({
  status: z
    .enum(["pending", "approved", "denied", "cancelled"])
    .default("pending"),
  limit: z.number().int().min(1).max(100).default(20),
  offset: z.number().int().min(0).default(0),
});

/** Approve a change request */
export const approveChangeRequestSchema = z.object({
  id: z.string().uuid(),
  reviewerNotes: z.string().max(1000).optional(),
});

/** Deny a change request */
export const denyChangeRequestSchema = z.object({
  id: z.string().uuid(),
  reviewerNotes: z.string().min(1, "Please provide a reason for denial").max(1000),
});

/** Cancel a change request (employee cancels their own) */
export const cancelChangeRequestSchema = z.object({
  id: z.string().uuid(),
});

/** Get own profile (portal) */
export const getMyProfileSchema = z.object({});
