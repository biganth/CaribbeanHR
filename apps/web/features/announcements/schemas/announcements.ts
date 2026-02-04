import { z } from "zod";

// ---------------------------------------------------------------------------
// Enum values matching Drizzle pgEnum definitions
// ---------------------------------------------------------------------------

export const announcementTargetValues = [
  "all",
  "department",
  "location",
  "specific",
] as const;

export const announcementPriorityValues = [
  "low",
  "normal",
  "high",
  "critical",
] as const;

export const announcementStatusValues = [
  "draft",
  "published",
  "archived",
] as const;

// ---------------------------------------------------------------------------
// Human-readable labels
// ---------------------------------------------------------------------------

export const PRIORITY_LABELS: Record<string, string> = {
  low: "Low",
  normal: "Normal",
  high: "High",
  critical: "Critical",
};

export const TARGET_LABELS: Record<string, string> = {
  all: "All Employees",
  department: "Specific Departments",
  location: "Specific Locations",
  specific: "Specific Employees",
};

export const STATUS_LABELS: Record<string, string> = {
  draft: "Draft",
  published: "Published",
  archived: "Archived",
};

// ---------------------------------------------------------------------------
// Reusable validators
// ---------------------------------------------------------------------------

const uuidSchema = z.string().uuid();

// ---------------------------------------------------------------------------
// Action schemas
// ---------------------------------------------------------------------------

export const listAnnouncementsSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  offset: z.coerce.number().int().min(0).optional().default(0),
  status: z.enum(announcementStatusValues).optional(),
  search: z.string().max(255).optional().nullable(),
});

export const listPortalAnnouncementsSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  offset: z.coerce.number().int().min(0).optional().default(0),
  unreadOnly: z.boolean().optional().default(false),
});

export const getAnnouncementSchema = z.object({
  id: uuidSchema,
});

export const createAnnouncementSchema = z.object({
  title: z.string().min(1, "Title is required").max(255),
  content: z.string().min(1, "Content is required"),
  targetAudience: z.enum(announcementTargetValues).default("all"),
  targetDepartmentIds: z.array(uuidSchema).optional().default([]),
  targetLocationIds: z.array(uuidSchema).optional().default([]),
  targetEmployeeIds: z.array(uuidSchema).optional().default([]),
  priority: z.enum(announcementPriorityValues).default("normal"),
  isPinned: z.boolean().default(false),
  showOnDashboard: z.boolean().default(true),
  publishAt: z.string().datetime().optional(),
  expiresAt: z.string().datetime().optional().nullable(),
  requiresAcknowledgment: z.boolean().default(false),
});

export const updateAnnouncementSchema = z.object({
  id: uuidSchema,
  title: z.string().min(1).max(255).optional(),
  content: z.string().min(1).optional(),
  targetAudience: z.enum(announcementTargetValues).optional(),
  targetDepartmentIds: z.array(uuidSchema).optional(),
  targetLocationIds: z.array(uuidSchema).optional(),
  targetEmployeeIds: z.array(uuidSchema).optional(),
  priority: z.enum(announcementPriorityValues).optional(),
  isPinned: z.boolean().optional(),
  showOnDashboard: z.boolean().optional(),
  publishAt: z.string().datetime().optional(),
  expiresAt: z.string().datetime().optional().nullable(),
  requiresAcknowledgment: z.boolean().optional(),
});

export const publishAnnouncementSchema = z.object({
  id: uuidSchema,
});

export const archiveAnnouncementSchema = z.object({
  id: uuidSchema,
});

export const deleteAnnouncementSchema = z.object({
  id: uuidSchema,
});

export const acknowledgeAnnouncementSchema = z.object({
  announcementId: uuidSchema,
});

export const getAcknowledgmentStatsSchema = z.object({
  announcementId: uuidSchema,
});
