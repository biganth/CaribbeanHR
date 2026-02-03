import {
  pgTable,
  pgEnum,
  uuid,
  text,
  date,
  decimal,
  timestamp,
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { organizations } from "./organizations";
import { employees } from "./employees";
import { departments } from "./departments";
import { locations } from "./locations";
import { jobTitles } from "./job-titles";

export const changeTypeEnum = pgEnum("change_type", [
  "hire",
  "promotion",
  "demotion",
  "transfer",
  "title_change",
  "department_change",
  "salary_change",
  "status_change",
  "termination",
  "rehire",
]);

export const employmentHistory = pgTable(
  "hr_employment_history",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    employeeId: uuid("employee_id")
      .notNull()
      .references(() => employees.id, { onDelete: "cascade" }),
    effectiveDate: date("effective_date").notNull(),
    changeType: changeTypeEnum("change_type").notNull(),

    // Previous values
    previousJobTitleId: uuid("previous_job_title_id").references(
      () => jobTitles.id,
    ),
    previousDepartmentId: uuid("previous_department_id").references(
      () => departments.id,
    ),
    previousLocationId: uuid("previous_location_id").references(
      () => locations.id,
    ),
    previousReportsTo: uuid("previous_reports_to"),
    previousSalary: decimal("previous_salary", { precision: 12, scale: 2 }),
    previousEmploymentStatus: text("previous_employment_status"),

    // New values
    newJobTitleId: uuid("new_job_title_id").references(() => jobTitles.id),
    newDepartmentId: uuid("new_department_id").references(
      () => departments.id,
    ),
    newLocationId: uuid("new_location_id").references(() => locations.id),
    newReportsTo: uuid("new_reports_to"),
    newSalary: decimal("new_salary", { precision: 12, scale: 2 }),
    newEmploymentStatus: text("new_employment_status"),

    // Metadata
    reason: text("reason"),
    notes: text("notes"),
    approvedBy: uuid("approved_by"),
    approvedAt: timestamp("approved_at", { withTimezone: true }),

    // System
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    createdBy: uuid("created_by"),
  },
  (table) => [
    index("hr_employment_history_employee_id_idx").on(table.employeeId),
    index("hr_employment_history_effective_date_idx").on(table.effectiveDate),
    index("hr_employment_history_org_id_idx").on(table.orgId),
  ],
);

export const employmentHistoryRelations = relations(
  employmentHistory,
  ({ one }) => ({
    employee: one(employees, {
      fields: [employmentHistory.employeeId],
      references: [employees.id],
    }),
    organization: one(organizations, {
      fields: [employmentHistory.orgId],
      references: [organizations.id],
    }),
    previousJobTitle: one(jobTitles, {
      fields: [employmentHistory.previousJobTitleId],
      references: [jobTitles.id],
      relationName: "previousJobTitle",
    }),
    newJobTitle: one(jobTitles, {
      fields: [employmentHistory.newJobTitleId],
      references: [jobTitles.id],
      relationName: "newJobTitle",
    }),
    previousDepartment: one(departments, {
      fields: [employmentHistory.previousDepartmentId],
      references: [departments.id],
      relationName: "previousDepartment",
    }),
    newDepartment: one(departments, {
      fields: [employmentHistory.newDepartmentId],
      references: [departments.id],
      relationName: "newDepartment",
    }),
    previousLocation: one(locations, {
      fields: [employmentHistory.previousLocationId],
      references: [locations.id],
      relationName: "previousLocation",
    }),
    newLocation: one(locations, {
      fields: [employmentHistory.newLocationId],
      references: [locations.id],
      relationName: "newLocation",
    }),
  }),
);
