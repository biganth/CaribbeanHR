import { z } from "zod";

// ---------------------------------------------------------------------------
// Enum values matching Drizzle pgEnum definitions
// ---------------------------------------------------------------------------

export const documentStatusValues = [
  "draft",
  "active",
  "archived",
  "expired",
] as const;

// ---------------------------------------------------------------------------
// Human-readable labels
// ---------------------------------------------------------------------------

export const DOCUMENT_STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  active: "Active",
  archived: "Archived",
  expired: "Expired",
};

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** Maximum file size for document uploads (50 MB) */
export const MAX_FILE_SIZE = 52_428_800;

/** Allowed MIME types for document uploads */
export const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  "text/plain",
  "text/csv",
  "image/png",
  "image/jpeg",
  "image/gif",
  "image/webp",
] as const;

// ---------------------------------------------------------------------------
// Reusable validators
// ---------------------------------------------------------------------------

const uuidSchema = z.string().uuid();

// ---------------------------------------------------------------------------
// Action schemas
// ---------------------------------------------------------------------------

export const uploadDocumentSchema = z.object({
  title: z.string().min(1, "Title is required").max(255),
  description: z.string().max(2000).optional().nullable(),
  categoryId: uuidSchema.optional().nullable(),
  ownerEmployeeId: uuidSchema.optional().nullable(),
  tags: z.array(z.string().max(100)).max(20).optional().default([]),
  status: z.enum(documentStatusValues).optional().default("draft"),
  expiresAt: z.string().datetime().optional().nullable(),
  // File metadata — validated server-side after reading FormData
  fileName: z.string().min(1).max(255),
  fileType: z.string().min(1).max(100),
  fileSize: z.number().int().min(1).max(MAX_FILE_SIZE),
  mimeType: z.string().max(255).optional().nullable(),
});

export type UploadDocumentInput = z.infer<typeof uploadDocumentSchema>;

export const listDocumentsSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  offset: z.coerce.number().int().min(0).optional().default(0),
  search: z.string().max(255).optional().nullable(),
  categoryId: uuidSchema.optional().nullable(),
  status: z.enum(documentStatusValues).optional().nullable(),
  ownerEmployeeId: uuidSchema.optional().nullable(),
  tags: z.array(z.string()).optional(),
  sortBy: z
    .enum(["title", "createdAt", "updatedAt", "fileSize"])
    .optional()
    .default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("desc"),
});

export type ListDocumentsInput = z.infer<typeof listDocumentsSchema>;

export const getDocumentSchema = z.object({
  id: uuidSchema,
});

export const updateDocumentSchema = z.object({
  id: uuidSchema,
  title: z.string().min(1).max(255).optional(),
  description: z.string().max(2000).optional().nullable(),
  categoryId: uuidSchema.optional().nullable(),
  ownerEmployeeId: uuidSchema.optional().nullable(),
  tags: z.array(z.string().max(100)).max(20).optional(),
  status: z.enum(documentStatusValues).optional(),
  expiresAt: z.string().datetime().optional().nullable(),
});

export type UpdateDocumentInput = z.infer<typeof updateDocumentSchema>;

export const archiveDocumentSchema = z.object({
  id: uuidSchema,
});

export const restoreDocumentSchema = z.object({
  id: uuidSchema,
});

export const deleteDocumentSchema = z.object({
  id: uuidSchema,
});

export const createNewVersionSchema = z.object({
  parentDocumentId: uuidSchema,
  title: z.string().min(1).max(255).optional(),
  description: z.string().max(2000).optional().nullable(),
  // File metadata for the new version
  fileName: z.string().min(1).max(255),
  fileType: z.string().min(1).max(100),
  fileSize: z.number().int().min(1).max(MAX_FILE_SIZE),
  mimeType: z.string().max(255).optional().nullable(),
});

export type CreateNewVersionInput = z.infer<typeof createNewVersionSchema>;

export const getDocumentDownloadUrlSchema = z.object({
  id: uuidSchema,
});

export const getDocumentVersionsSchema = z.object({
  documentId: uuidSchema,
});
