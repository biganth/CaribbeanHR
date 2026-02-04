import { z } from "zod";

// ---------------------------------------------------------------------------
// Enum values matching Drizzle pgEnum definitions
// ---------------------------------------------------------------------------

export const signatureRequestStatusValues = [
  "draft",
  "pending",
  "completed",
  "cancelled",
  "expired",
] as const;

export const signatureRecipientStatusValues = [
  "pending",
  "signed",
  "declined",
  "expired",
] as const;

export const signatureTypeValues = ["drawn", "typed"] as const;

// ---------------------------------------------------------------------------
// Human-readable labels
// ---------------------------------------------------------------------------

export const SIGNATURE_REQUEST_STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  pending: "Pending",
  completed: "Completed",
  cancelled: "Cancelled",
  expired: "Expired",
};

export const SIGNATURE_RECIPIENT_STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  signed: "Signed",
  declined: "Declined",
  expired: "Expired",
};

// ---------------------------------------------------------------------------
// Reusable validators
// ---------------------------------------------------------------------------

const uuidSchema = z.string().uuid();

// ---------------------------------------------------------------------------
// Action schemas
// ---------------------------------------------------------------------------

/** Create a new signature request (draft state). */
export const createSignatureRequestSchema = z.object({
  documentId: uuidSchema,
  title: z.string().min(1, "Title is required").max(255),
  message: z.string().max(2000).optional().nullable(),
  recipients: z
    .array(
      z.object({
        employeeId: uuidSchema,
        signOrder: z.number().int().min(0).default(0),
      }),
    )
    .min(1, "At least one recipient is required"),
  expiresAt: z.string().datetime().optional().nullable(),
});

export type CreateSignatureRequestInput = z.infer<
  typeof createSignatureRequestSchema
>;

/** Send a draft signature request (transitions draft -> pending). */
export const sendSignatureRequestSchema = z.object({
  requestId: uuidSchema,
});

export type SendSignatureRequestInput = z.infer<
  typeof sendSignatureRequestSchema
>;

/** Sign a signature request as a recipient. */
export const signDocumentSchema = z.object({
  requestId: uuidSchema,
  signatureData: z
    .string()
    .min(1, "Signature data is required")
    .max(500_000, "Signature data too large"),
  signatureType: z.enum(signatureTypeValues),
});

export type SignDocumentInput = z.infer<typeof signDocumentSchema>;

/** Decline a signature request as a recipient. */
export const declineSignatureSchema = z.object({
  requestId: uuidSchema,
  reason: z.string().min(1, "A reason is required").max(1000),
});

export type DeclineSignatureInput = z.infer<typeof declineSignatureSchema>;

/** Cancel a signature request (creator/admin only). */
export const cancelSignatureRequestSchema = z.object({
  requestId: uuidSchema,
});

export type CancelSignatureRequestInput = z.infer<
  typeof cancelSignatureRequestSchema
>;

/** List signature requests with filters. */
export const listSignatureRequestsSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  offset: z.coerce.number().int().min(0).optional().default(0),
  status: z.enum(signatureRequestStatusValues).optional().nullable(),
  documentId: uuidSchema.optional().nullable(),
  search: z.string().max(255).optional().nullable(),
});

export type ListSignatureRequestsInput = z.infer<
  typeof listSignatureRequestsSchema
>;

/** Get a single signature request with recipients. */
export const getSignatureRequestSchema = z.object({
  id: uuidSchema,
});

export type GetSignatureRequestInput = z.infer<
  typeof getSignatureRequestSchema
>;

/** List pending signature requests for the current employee. */
export const listMyPendingSignaturesSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  offset: z.coerce.number().int().min(0).optional().default(0),
});

export type ListMyPendingSignaturesInput = z.infer<
  typeof listMyPendingSignaturesSchema
>;
