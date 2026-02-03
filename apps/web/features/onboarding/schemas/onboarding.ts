import { z } from "zod";

// ---------------------------------------------------------------------------
// Enum values matching Drizzle pgEnum definitions
// ---------------------------------------------------------------------------

export const onboardingPhaseValues = [
  "pre_boarding",
  "day_one",
  "first_week",
  "first_month",
  "ongoing",
] as const;

export const taskCategoryValues = [
  "paperwork",
  "system_access",
  "training",
  "introduction",
  "equipment",
  "compliance",
  "other",
] as const;

export const assignmentTypeValues = [
  "specific_user",
  "manager",
  "hr_contact",
  "buddy",
  "employee",
] as const;

export const sessionStatusValues = [
  "not_started",
  "in_progress",
  "completed",
  "cancelled",
  "on_hold",
] as const;

export const taskStatusValues = [
  "pending",
  "in_progress",
  "completed",
  "skipped",
  "blocked",
] as const;

// ---------------------------------------------------------------------------
// Reusable validators
// ---------------------------------------------------------------------------

const uuidSchema = z.string().uuid();
const optionalUuid = z.string().uuid().nullish();
const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

// ---------------------------------------------------------------------------
// Template schemas
// ---------------------------------------------------------------------------

export const createTemplateSchema = z.object({
  name: z.string().min(1, "Name is required").max(255),
  code: z
    .string()
    .min(1, "Code is required")
    .max(50)
    .regex(
      /^[a-z0-9_-]+$/,
      "Code must be lowercase alphanumeric with hyphens/underscores",
    ),
  description: z.string().nullish(),
  departmentId: optionalUuid,
  employmentType: z.string().max(50).nullish(),
  estimatedDurationDays: z.coerce.number().int().positive().nullish(),
  isDefault: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
});

export const updateTemplateSchema = createTemplateSchema.partial().extend({
  id: uuidSchema,
});

export const deleteTemplateSchema = z.object({ id: uuidSchema });

export const getTemplateSchema = z.object({ id: uuidSchema });

export const listTemplatesSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).optional().default(25),
  offset: z.coerce.number().int().min(0).optional().default(0),
  search: z.string().optional(),
  departmentId: optionalUuid,
  isActive: z.boolean().optional(),
  sortBy: z
    .enum(["name", "code", "createdAt", "updatedAt"])
    .optional()
    .default("name"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("asc"),
});

// ---------------------------------------------------------------------------
// Task template schemas
// ---------------------------------------------------------------------------

export const createTaskTemplateSchema = z.object({
  templateId: uuidSchema,
  title: z.string().min(1, "Title is required").max(255),
  description: z.string().nullish(),
  phase: z.enum(onboardingPhaseValues).default("first_week"),
  category: z.enum(taskCategoryValues).default("other"),
  assignmentType: z.enum(assignmentTypeValues).default("hr_contact"),
  assignedToUserId: optionalUuid,
  sortOrder: z.coerce.number().int().min(0).optional().default(0),
  dueDaysAfterStart: z.coerce.number().int().min(0).nullish(),
  isMandatory: z.boolean().optional().default(true),
  requiresDocumentUpload: z.boolean().optional().default(false),
});

export const updateTaskTemplateSchema = createTaskTemplateSchema
  .partial()
  .extend({
    id: uuidSchema,
  });

export const deleteTaskTemplateSchema = z.object({ id: uuidSchema });

export const reorderTaskTemplatesSchema = z.object({
  templateId: uuidSchema,
  taskIds: z.array(uuidSchema).min(1),
});

// ---------------------------------------------------------------------------
// Session schemas
// ---------------------------------------------------------------------------

export const createSessionSchema = z.object({
  employeeId: uuidSchema,
  templateId: uuidSchema,
  startDate: dateString,
  expectedEndDate: dateString.nullish(),
  hrContactId: optionalUuid,
  buddyId: optionalUuid,
  notes: z.string().nullish(),
});

export const updateSessionSchema = z.object({
  id: uuidSchema,
  status: z.enum(sessionStatusValues).optional(),
  expectedEndDate: dateString.nullish(),
  hrContactId: optionalUuid,
  buddyId: optionalUuid,
  notes: z.string().nullish(),
});

export const getSessionSchema = z.object({ id: uuidSchema });

export const listSessionsSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).optional().default(25),
  offset: z.coerce.number().int().min(0).optional().default(0),
  search: z.string().optional(),
  status: z.enum(sessionStatusValues).optional(),
  employeeId: optionalUuid,
  sortBy: z
    .enum(["startDate", "status", "progressPercentage", "createdAt"])
    .optional()
    .default("createdAt"),
  sortOrder: z.enum(["asc", "desc"]).optional().default("desc"),
});

// ---------------------------------------------------------------------------
// Task schemas
// ---------------------------------------------------------------------------

export const updateTaskStatusSchema = z.object({
  id: uuidSchema,
  status: z.enum(taskStatusValues),
  skippedReason: z.string().nullish(),
  notes: z.string().nullish(),
});

export const reassignTaskSchema = z.object({
  id: uuidSchema,
  assignedToId: uuidSchema,
});

export const addAdHocTaskSchema = z.object({
  sessionId: uuidSchema,
  title: z.string().min(1, "Title is required").max(255),
  description: z.string().nullish(),
  phase: z.enum(onboardingPhaseValues).default("first_week"),
  category: z.enum(taskCategoryValues).default("other"),
  assignmentType: z.enum(assignmentTypeValues).default("hr_contact"),
  assignedToId: optionalUuid,
  dueDate: dateString.nullish(),
  isMandatory: z.boolean().optional().default(false),
  requiresDocumentUpload: z.boolean().optional().default(false),
});

export const listMyTasksSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).optional().default(50),
  offset: z.coerce.number().int().min(0).optional().default(0),
  status: z.enum(taskStatusValues).optional(),
});

// ---------------------------------------------------------------------------
// Checklist item schemas
// ---------------------------------------------------------------------------

export const addChecklistItemSchema = z.object({
  sessionId: uuidSchema,
  label: z.string().min(1, "Label is required").max(255),
  sortOrder: z.coerce.number().int().min(0).optional().default(0),
});

export const toggleChecklistItemSchema = z.object({
  id: uuidSchema,
  isCompleted: z.boolean(),
});

export const deleteChecklistItemSchema = z.object({ id: uuidSchema });

// ---------------------------------------------------------------------------
// Document upload schema
// ---------------------------------------------------------------------------

export const uploadTaskDocumentSchema = z.object({
  taskId: uuidSchema,
  sessionId: uuidSchema,
  fileName: z.string().min(1).max(255),
  fileType: z.string().max(100).nullish(),
  fileSize: z.coerce.number().int().positive().nullish(),
  storagePath: z.string().min(1),
});

export const deleteTaskDocumentSchema = z.object({ id: uuidSchema });

// ---------------------------------------------------------------------------
// Notification schemas
// ---------------------------------------------------------------------------

export const listNotificationsSchema = z.object({
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
  offset: z.coerce.number().int().min(0).optional().default(0),
  unreadOnly: z.boolean().optional().default(false),
});

export const markNotificationReadSchema = z.object({ id: uuidSchema });

export const markAllNotificationsReadSchema = z.object({});

// ---------------------------------------------------------------------------
// Exported types
// ---------------------------------------------------------------------------

export type CreateTemplateInput = z.infer<typeof createTemplateSchema>;
export type UpdateTemplateInput = z.infer<typeof updateTemplateSchema>;
export type ListTemplatesInput = z.infer<typeof listTemplatesSchema>;
export type CreateTaskTemplateInput = z.infer<typeof createTaskTemplateSchema>;
export type UpdateTaskTemplateInput = z.infer<typeof updateTaskTemplateSchema>;
export type ReorderTaskTemplatesInput = z.infer<
  typeof reorderTaskTemplatesSchema
>;
export type CreateSessionInput = z.infer<typeof createSessionSchema>;
export type UpdateSessionInput = z.infer<typeof updateSessionSchema>;
export type ListSessionsInput = z.infer<typeof listSessionsSchema>;
export type UpdateTaskStatusInput = z.infer<typeof updateTaskStatusSchema>;
export type ReassignTaskInput = z.infer<typeof reassignTaskSchema>;
export type AddAdHocTaskInput = z.infer<typeof addAdHocTaskSchema>;
export type ListMyTasksInput = z.infer<typeof listMyTasksSchema>;
export type AddChecklistItemInput = z.infer<typeof addChecklistItemSchema>;
export type ToggleChecklistItemInput = z.infer<
  typeof toggleChecklistItemSchema
>;
export type UploadTaskDocumentInput = z.infer<typeof uploadTaskDocumentSchema>;
export type ListNotificationsInput = z.infer<typeof listNotificationsSchema>;
