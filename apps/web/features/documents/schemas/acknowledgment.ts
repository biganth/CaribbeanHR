import { z } from "zod";

const uuidSchema = z.string().uuid();

// ---------------------------------------------------------------------------
// Acknowledge a document
// ---------------------------------------------------------------------------

export const acknowledgeDocumentSchema = z.object({
  documentId: uuidSchema,
  notes: z.string().max(1000).optional().nullable(),
});

export type AcknowledgeDocumentInput = z.infer<
  typeof acknowledgeDocumentSchema
>;

// ---------------------------------------------------------------------------
// List acknowledgments for a document (admin view — stats)
// ---------------------------------------------------------------------------

export const listDocumentAcknowledgmentsSchema = z.object({
  documentId: uuidSchema,
  limit: z.coerce.number().int().min(1).max(100).optional().default(50),
  offset: z.coerce.number().int().min(0).optional().default(0),
});

export type ListDocumentAcknowledgmentsInput = z.infer<
  typeof listDocumentAcknowledgmentsSchema
>;

// ---------------------------------------------------------------------------
// Get acknowledgment stats for a document
// ---------------------------------------------------------------------------

export const getAcknowledgmentStatsSchema = z.object({
  documentId: uuidSchema,
});

// ---------------------------------------------------------------------------
// List documents requiring acknowledgment for the current employee
// ---------------------------------------------------------------------------

export const listMyPendingAcknowledgmentsSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  offset: z.coerce.number().int().min(0).optional().default(0),
  includeAcknowledged: z.boolean().optional().default(false),
});

export type ListMyPendingAcknowledgmentsInput = z.infer<
  typeof listMyPendingAcknowledgmentsSchema
>;
