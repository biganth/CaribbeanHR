import {
  pgTable,
  pgEnum,
  uuid,
  varchar,
  text,
  integer,
  boolean,
  date,
  timestamp,
  index,
} from "drizzle-orm/pg-core";
import { relations, sql } from "drizzle-orm";
import { organizations } from "./organizations";
import { employees } from "./employees";
import { onboardingTemplates } from "./onboarding-templates";

// Enums
export const onboardingSessionStatusEnum = pgEnum("onboarding_session_status", [
  "not_started",
  "in_progress",
  "completed",
  "cancelled",
  "on_hold",
]);

// Onboarding Sessions — active onboarding instance for a specific employee
export const onboardingSessions = pgTable(
  "hr_onboarding_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    // References
    employeeId: uuid("employee_id")
      .notNull()
      .references(() => employees.id, { onDelete: "cascade" }),
    templateId: uuid("template_id")
      .notNull()
      .references(() => onboardingTemplates.id),

    // Dates
    startDate: date("start_date").notNull(),
    expectedEndDate: date("expected_end_date"),
    completedDate: date("completed_date"),

    // Status
    status: onboardingSessionStatusEnum("status")
      .notNull()
      .default("not_started"),

    // Progress
    totalTasks: integer("total_tasks").notNull().default(0),
    completedTasks: integer("completed_tasks").notNull().default(0),
    progressPercentage: integer("progress_percentage")
      .generatedAlwaysAs(
        sql`CASE WHEN total_tasks = 0 THEN 0 ELSE ROUND((completed_tasks::numeric / total_tasks::numeric) * 100) END`,
      )
      .notNull(),

    // Assigned people
    hrContactId: uuid("hr_contact_id").references(() => employees.id),
    buddyId: uuid("buddy_id").references(() => employees.id),

    // Notes
    notes: text("notes"),

    // Multi-tenancy
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id),

    // Audit
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
    createdBy: uuid("created_by"),
    updatedBy: uuid("updated_by"),
  },
  (table) => [
    index("hr_onboarding_sessions_employee_id_idx").on(table.employeeId),
    index("hr_onboarding_sessions_template_id_idx").on(table.templateId),
    index("hr_onboarding_sessions_status_idx").on(table.status),
    index("hr_onboarding_sessions_org_id_idx").on(table.orgId),
  ],
);

export const onboardingSessionsRelations = relations(
  onboardingSessions,
  ({ one, many }) => ({
    employee: one(employees, {
      fields: [onboardingSessions.employeeId],
      references: [employees.id],
      relationName: "sessionEmployee",
    }),
    template: one(onboardingTemplates, {
      fields: [onboardingSessions.templateId],
      references: [onboardingTemplates.id],
    }),
    hrContact: one(employees, {
      fields: [onboardingSessions.hrContactId],
      references: [employees.id],
      relationName: "sessionHrContact",
    }),
    buddy: one(employees, {
      fields: [onboardingSessions.buddyId],
      references: [employees.id],
      relationName: "sessionBuddy",
    }),
    organization: one(organizations, {
      fields: [onboardingSessions.orgId],
      references: [organizations.id],
    }),
    tasks: many(onboardingTasks),
    checklistItems: many(onboardingChecklistItems),
  }),
);

// ---------------------------------------------------------------------------
// Onboarding Task Status
// ---------------------------------------------------------------------------

export const onboardingTaskStatusEnum = pgEnum("onboarding_task_status", [
  "pending",
  "in_progress",
  "completed",
  "skipped",
  "blocked",
]);

// Onboarding Tasks — task instances (copied from templates)
export const onboardingTasks = pgTable(
  "hr_onboarding_tasks",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    // Parent session
    sessionId: uuid("session_id")
      .notNull()
      .references(() => onboardingSessions.id, { onDelete: "cascade" }),

    // Source template task (nullable — tasks can be added ad-hoc)
    taskTemplateId: uuid("task_template_id"),

    // Task details (copied from template, can be customized)
    title: varchar("title", { length: 255 }).notNull(),
    description: text("description"),
    phase: varchar("phase", { length: 50 }).notNull().default("first_week"),
    category: varchar("category", { length: 50 }).notNull().default("other"),

    // Assignment
    assignmentType: varchar("assignment_type", { length: 50 })
      .notNull()
      .default("hr_contact"),
    assignedToId: uuid("assigned_to_id").references(() => employees.id),

    // Status
    status: onboardingTaskStatusEnum("status").notNull().default("pending"),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    completedBy: uuid("completed_by"),
    skippedReason: text("skipped_reason"),

    // Configuration
    sortOrder: integer("sort_order").notNull().default(0),
    dueDate: date("due_date"),
    isMandatory: boolean("is_mandatory").notNull().default(true),
    requiresDocumentUpload: boolean("requires_document_upload")
      .notNull()
      .default(false),

    // Notes
    notes: text("notes"),

    // Multi-tenancy
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id),

    // Audit
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index("hr_onboarding_tasks_session_id_idx").on(table.sessionId),
    index("hr_onboarding_tasks_assigned_to_id_idx").on(table.assignedToId),
    index("hr_onboarding_tasks_status_idx").on(table.status),
    index("hr_onboarding_tasks_org_id_idx").on(table.orgId),
  ],
);

export const onboardingTasksRelations = relations(
  onboardingTasks,
  ({ one, many }) => ({
    session: one(onboardingSessions, {
      fields: [onboardingTasks.sessionId],
      references: [onboardingSessions.id],
    }),
    assignedTo: one(employees, {
      fields: [onboardingTasks.assignedToId],
      references: [employees.id],
    }),
    organization: one(organizations, {
      fields: [onboardingTasks.orgId],
      references: [organizations.id],
    }),
    documents: many(onboardingTaskDocuments),
  }),
);

// ---------------------------------------------------------------------------
// Onboarding Task Documents
// ---------------------------------------------------------------------------

// Documents collected during onboarding tasks
export const onboardingTaskDocuments = pgTable(
  "hr_onboarding_task_documents",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    // References
    taskId: uuid("task_id")
      .notNull()
      .references(() => onboardingTasks.id, { onDelete: "cascade" }),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => onboardingSessions.id, { onDelete: "cascade" }),

    // File info
    fileName: varchar("file_name", { length: 255 }).notNull(),
    fileType: varchar("file_type", { length: 100 }),
    fileSize: integer("file_size"), // bytes
    storagePath: text("storage_path").notNull(), // Supabase Storage path

    // Multi-tenancy
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id),

    // Audit
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    uploadedBy: uuid("uploaded_by"),
  },
  (table) => [
    index("hr_onboarding_task_documents_task_id_idx").on(table.taskId),
    index("hr_onboarding_task_documents_session_id_idx").on(table.sessionId),
    index("hr_onboarding_task_documents_org_id_idx").on(table.orgId),
  ],
);

export const onboardingTaskDocumentsRelations = relations(
  onboardingTaskDocuments,
  ({ one }) => ({
    task: one(onboardingTasks, {
      fields: [onboardingTaskDocuments.taskId],
      references: [onboardingTasks.id],
    }),
    session: one(onboardingSessions, {
      fields: [onboardingTaskDocuments.sessionId],
      references: [onboardingSessions.id],
    }),
    organization: one(organizations, {
      fields: [onboardingTaskDocuments.orgId],
      references: [organizations.id],
    }),
  }),
);

// ---------------------------------------------------------------------------
// Onboarding Checklist Items — lightweight quick items
// ---------------------------------------------------------------------------

export const onboardingChecklistItems = pgTable(
  "hr_onboarding_checklist_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    // Parent session
    sessionId: uuid("session_id")
      .notNull()
      .references(() => onboardingSessions.id, { onDelete: "cascade" }),

    // Item details
    label: varchar("label", { length: 255 }).notNull(),
    isCompleted: boolean("is_completed").notNull().default(false),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    completedBy: uuid("completed_by"),
    sortOrder: integer("sort_order").notNull().default(0),

    // Multi-tenancy
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id),

    // Audit
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("hr_onboarding_checklist_items_session_id_idx").on(table.sessionId),
    index("hr_onboarding_checklist_items_org_id_idx").on(table.orgId),
  ],
);

export const onboardingChecklistItemsRelations = relations(
  onboardingChecklistItems,
  ({ one }) => ({
    session: one(onboardingSessions, {
      fields: [onboardingChecklistItems.sessionId],
      references: [onboardingSessions.id],
    }),
    organization: one(organizations, {
      fields: [onboardingChecklistItems.orgId],
      references: [organizations.id],
    }),
  }),
);
