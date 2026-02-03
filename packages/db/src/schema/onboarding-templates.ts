import {
  pgTable,
  pgEnum,
  uuid,
  varchar,
  text,
  integer,
  boolean,
  timestamp,
  index,
  unique,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { organizations } from "./organizations";
import { departments } from "./departments";

// Enums
export const onboardingPhaseEnum = pgEnum("onboarding_phase", [
  "pre_boarding",
  "day_one",
  "first_week",
  "first_month",
  "ongoing",
]);

export const taskCategoryEnum = pgEnum("onboarding_task_category", [
  "paperwork",
  "system_access",
  "training",
  "introduction",
  "equipment",
  "compliance",
  "other",
]);

export const assignmentTypeEnum = pgEnum("onboarding_assignment_type", [
  "specific_user",
  "manager",
  "hr_contact",
  "buddy",
  "employee",
]);

// Onboarding Templates — blueprint definitions (per department, employment type)
export const onboardingTemplates = pgTable(
  "hr_onboarding_templates",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    // Identity
    name: varchar("name", { length: 255 }).notNull(),
    code: varchar("code", { length: 50 }).notNull(),
    description: text("description"),

    // Scoping
    departmentId: uuid("department_id").references(() => departments.id),
    employmentType: varchar("employment_type", { length: 50 }), // full_time, part_time, contract, etc.

    // Configuration
    estimatedDurationDays: integer("estimated_duration_days"),
    isDefault: boolean("is_default").notNull().default(false),
    isActive: boolean("is_active").notNull().default(true),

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
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdBy: uuid("created_by"),
    updatedBy: uuid("updated_by"),
  },
  (table) => [
    index("hr_onboarding_templates_org_id_idx").on(table.orgId),
    index("hr_onboarding_templates_department_id_idx").on(table.departmentId),
    unique("hr_onboarding_templates_org_id_code_unique").on(
      table.orgId,
      table.code,
    ),
  ],
);

export const onboardingTemplatesRelations = relations(
  onboardingTemplates,
  ({ one, many }) => ({
    organization: one(organizations, {
      fields: [onboardingTemplates.orgId],
      references: [organizations.id],
    }),
    department: one(departments, {
      fields: [onboardingTemplates.departmentId],
      references: [departments.id],
    }),
    taskTemplates: many(onboardingTaskTemplates),
  }),
);

// Onboarding Task Templates — tasks within a template
export const onboardingTaskTemplates = pgTable(
  "hr_onboarding_task_templates",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    // Parent template
    templateId: uuid("template_id")
      .notNull()
      .references(() => onboardingTemplates.id, { onDelete: "cascade" }),

    // Task details
    title: varchar("title", { length: 255 }).notNull(),
    description: text("description"),
    phase: onboardingPhaseEnum("phase").notNull().default("first_week"),
    category: taskCategoryEnum("category").notNull().default("other"),

    // Assignment
    assignmentType: assignmentTypeEnum("assignment_type")
      .notNull()
      .default("hr_contact"),
    assignedToUserId: uuid("assigned_to_user_id"), // for specific_user type

    // Configuration
    sortOrder: integer("sort_order").notNull().default(0),
    dueDaysAfterStart: integer("due_days_after_start"), // days after session start
    isMandatory: boolean("is_mandatory").notNull().default(true),
    requiresDocumentUpload: boolean("requires_document_upload")
      .notNull()
      .default(false),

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
    index("hr_onboarding_task_templates_template_id_idx").on(table.templateId),
    index("hr_onboarding_task_templates_phase_idx").on(table.phase),
    index("hr_onboarding_task_templates_org_id_idx").on(table.orgId),
  ],
);

export const onboardingTaskTemplatesRelations = relations(
  onboardingTaskTemplates,
  ({ one }) => ({
    template: one(onboardingTemplates, {
      fields: [onboardingTaskTemplates.templateId],
      references: [onboardingTemplates.id],
    }),
    organization: one(organizations, {
      fields: [onboardingTaskTemplates.orgId],
      references: [organizations.id],
    }),
  }),
);
