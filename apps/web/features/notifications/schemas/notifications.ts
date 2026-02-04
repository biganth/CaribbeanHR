import { z } from "zod";

// ---------------------------------------------------------------------------
// Enum values matching Drizzle pgEnum definitions
// ---------------------------------------------------------------------------

export const notificationTypeValues = [
  // Time Off
  "time_off_request",
  "time_off_approved",
  "time_off_denied",
  "time_off_cancelled",
  // Onboarding
  "onboarding_task_assigned",
  "onboarding_task_due_soon",
  "onboarding_task_overdue",
  "onboarding_task_completed",
  "onboarding_session_started",
  "onboarding_session_completed",
  "onboarding_reminder",
  // Self-Service Portal
  "profile_update_approved",
  "profile_update_denied",
  "announcement",
  "document_shared",
  "birthday",
  "work_anniversary",
  "approval_needed",
  "system",
  "reminder",
  "general",
  // Signatures (Stage 6.5)
  "signature_requested",
  "signature_completed",
  "signature_declined",
  // Documents (Stage 6.6)
  "document_acknowledgment_required",
  "document_expiring_soon",
  "document_expired",
] as const;

export const notificationPriorityValues = [
  "low",
  "normal",
  "high",
  "urgent",
] as const;

export const notificationFrequencyValues = [
  "immediate",
  "daily_digest",
  "weekly_digest",
  "never",
] as const;

// ---------------------------------------------------------------------------
// Notification type categories for preferences UI grouping
// ---------------------------------------------------------------------------

export const NOTIFICATION_TYPE_CATEGORIES = {
  time_off: {
    label: "Time Off",
    types: [
      "time_off_request",
      "time_off_approved",
      "time_off_denied",
      "time_off_cancelled",
    ],
  },
  onboarding: {
    label: "Onboarding",
    types: [
      "onboarding_task_assigned",
      "onboarding_task_due_soon",
      "onboarding_task_overdue",
      "onboarding_task_completed",
      "onboarding_session_started",
      "onboarding_session_completed",
      "onboarding_reminder",
    ],
  },
  self_service: {
    label: "Self-Service",
    types: [
      "profile_update_approved",
      "profile_update_denied",
      "announcement",
    ],
  },
  people: {
    label: "People",
    types: ["birthday", "work_anniversary"],
  },
  documents: {
    label: "Documents",
    types: [
      "document_shared",
      "document_acknowledgment_required",
      "document_expiring_soon",
      "document_expired",
    ],
  },
  general: {
    label: "General",
    types: ["approval_needed", "system", "reminder", "general"],
  },
} as const;

// Human-readable labels for all notification types
export const NOTIFICATION_TYPE_LABELS: Record<string, string> = {
  time_off_request: "Time Off Request",
  time_off_approved: "Time Off Approved",
  time_off_denied: "Time Off Denied",
  time_off_cancelled: "Time Off Cancelled",
  onboarding_task_assigned: "Task Assigned",
  onboarding_task_completed: "Task Completed",
  onboarding_session_started: "Onboarding Started",
  onboarding_session_completed: "Onboarding Completed",
  onboarding_task_due_soon: "Task Due Soon",
  onboarding_task_overdue: "Task Overdue",
  onboarding_reminder: "Reminder",
  profile_update_approved: "Profile Update Approved",
  profile_update_denied: "Profile Update Denied",
  announcement: "Announcement",
  document_shared: "Document Shared",
  birthday: "Birthday",
  work_anniversary: "Work Anniversary",
  approval_needed: "Approval Needed",
  system: "System",
  reminder: "Reminder",
  general: "Notification",
  signature_requested: "Signature Requested",
  signature_completed: "Signature Completed",
  signature_declined: "Signature Declined",
  document_acknowledgment_required: "Acknowledgment Required",
  document_expiring_soon: "Document Expiring Soon",
  document_expired: "Document Expired",
};

// ---------------------------------------------------------------------------
// Reusable validators
// ---------------------------------------------------------------------------

const uuidSchema = z.string().uuid();

// ---------------------------------------------------------------------------
// Notification action schemas
// ---------------------------------------------------------------------------

export const listNotificationsSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  offset: z.coerce.number().int().min(0).optional().default(0),
  unreadOnly: z.boolean().optional().default(false),
  type: z.enum(notificationTypeValues).optional(),
  archived: z.boolean().optional().default(false),
});

export const markNotificationReadSchema = z.object({
  id: uuidSchema,
});

export const markAllNotificationsReadSchema = z.object({});

export const archiveNotificationSchema = z.object({
  id: uuidSchema,
});

export const archiveAllReadSchema = z.object({});

export const deleteNotificationSchema = z.object({
  id: uuidSchema,
});

export const createNotificationSchema = z.object({
  recipientId: uuidSchema,
  type: z.enum(notificationTypeValues),
  title: z.string().min(1).max(255),
  message: z.string().optional(),
  actionUrl: z.string().optional(),
  priority: z.enum(notificationPriorityValues).optional().default("normal"),
  entityType: z.string().max(100).optional(),
  entityId: uuidSchema.optional(),
});

// ---------------------------------------------------------------------------
// Notification preferences schemas
// ---------------------------------------------------------------------------

export const getPreferencesSchema = z.object({});

export const updatePreferenceSchema = z.object({
  notificationType: z.string().min(1).max(100),
  inApp: z.boolean().optional(),
  email: z.boolean().optional(),
  push: z.boolean().optional(),
  frequency: z.enum(notificationFrequencyValues).optional(),
});

export const updatePreferencesBatchSchema = z.object({
  preferences: z.array(
    z.object({
      notificationType: z.string().min(1).max(100),
      inApp: z.boolean(),
      email: z.boolean(),
      push: z.boolean(),
      frequency: z.enum(notificationFrequencyValues),
    }),
  ),
});
