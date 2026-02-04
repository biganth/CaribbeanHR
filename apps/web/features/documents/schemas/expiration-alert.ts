import { z } from "zod";

const uuidSchema = z.string().uuid();

export const expirationAlertStatusValues = [
  "active",
  "sent",
  "dismissed",
] as const;

// ---------------------------------------------------------------------------
// Create an expiration alert for a document
// ---------------------------------------------------------------------------

export const createExpirationAlertSchema = z.object({
  documentId: uuidSchema,
  alertDaysBefore: z.coerce.number().int().min(1).max(365).default(30),
  isRecurring: z.boolean().optional().default(false),
});

export type CreateExpirationAlertInput = z.infer<
  typeof createExpirationAlertSchema
>;

// ---------------------------------------------------------------------------
// List expiration alerts
// ---------------------------------------------------------------------------

export const listExpirationAlertsSchema = z.object({
  status: z.enum(expirationAlertStatusValues).optional().nullable(),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  offset: z.coerce.number().int().min(0).optional().default(0),
});

export type ListExpirationAlertsInput = z.infer<
  typeof listExpirationAlertsSchema
>;

// ---------------------------------------------------------------------------
// Dismiss an expiration alert
// ---------------------------------------------------------------------------

export const dismissAlertSchema = z.object({
  id: uuidSchema,
});

// ---------------------------------------------------------------------------
// Check for expiring documents (batch scan)
// ---------------------------------------------------------------------------

export const checkExpiringDocumentsSchema = z.object({
  dryRun: z.boolean().optional().default(false),
});
