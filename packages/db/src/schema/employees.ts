import {
  pgTable,
  pgEnum,
  uuid,
  varchar,
  text,
  date,
  timestamp,
  decimal,
  index,
  unique,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { organizations } from "./organizations";
import { departments } from "./departments";
import { divisions } from "./divisions";
import { locations } from "./locations";
import { jobTitles } from "./job-titles";

// Enums
export const genderEnum = pgEnum("gender", [
  "male",
  "female",
  "non_binary",
  "other",
  "prefer_not_to_say",
]);

export const maritalStatusEnum = pgEnum("marital_status", [
  "single",
  "married",
  "divorced",
  "widowed",
  "separated",
  "domestic_partnership",
]);

export const employmentStatusEnum = pgEnum("employment_status", [
  "active",
  "inactive",
  "terminated",
  "on_leave",
  "suspended",
]);

export const employmentTypeEnum = pgEnum("employment_type", [
  "full_time",
  "part_time",
  "contract",
  "temporary",
  "intern",
]);

export const payFrequencyEnum = pgEnum("pay_frequency", [
  "weekly",
  "biweekly",
  "semi_monthly",
  "monthly",
  "annually",
]);

export const payTypeEnum = pgEnum("pay_type", [
  "salary",
  "hourly",
  "commission",
  "piece_rate",
]);

// Employees table
export const employees = pgTable(
  "hr_employees",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    // Personal
    firstName: varchar("first_name", { length: 100 }).notNull(),
    middleName: varchar("middle_name", { length: 100 }),
    lastName: varchar("last_name", { length: 100 }).notNull(),
    preferredName: varchar("preferred_name", { length: 100 }),
    dateOfBirth: date("date_of_birth"),
    gender: genderEnum("gender"),
    maritalStatus: maritalStatusEnum("marital_status"),
    nationality: varchar("nationality", { length: 100 }),

    // Contact
    personalEmail: varchar("personal_email", { length: 255 }),
    workEmail: varchar("work_email", { length: 255 }).notNull(),
    personalPhone: varchar("personal_phone", { length: 50 }),
    workPhone: varchar("work_phone", { length: 50 }),
    mobilePhone: varchar("mobile_phone", { length: 50 }),

    // Employment
    employeeNumber: varchar("employee_number", { length: 50 }).notNull(),
    hireDate: date("hire_date").notNull(),
    originalHireDate: date("original_hire_date"),
    terminationDate: date("termination_date"),
    employmentStatus: employmentStatusEnum("employment_status")
      .notNull()
      .default("active"),
    employmentType: employmentTypeEnum("employment_type")
      .notNull()
      .default("full_time"),

    // Job
    jobTitleId: uuid("job_title_id").references(() => jobTitles.id),
    departmentId: uuid("department_id").references(() => departments.id),
    divisionId: uuid("division_id").references(() => divisions.id),
    locationId: uuid("location_id").references(() => locations.id),
    reportsTo: uuid("reports_to"),

    // Compensation
    salaryAmount: decimal("salary_amount", { precision: 12, scale: 2 }),
    salaryCurrency: varchar("salary_currency", { length: 3 })
      .notNull()
      .default("BBD"),
    payFrequency: payFrequencyEnum("pay_frequency"),
    payType: payTypeEnum("pay_type"),

    // Barbados-specific
    nationalId: varchar("national_id", { length: 50 }),
    nisNumber: varchar("nis_number", { length: 50 }),
    taxId: varchar("tax_id", { length: 50 }),
    workPermitNumber: varchar("work_permit_number", { length: 100 }),
    workPermitExpiry: date("work_permit_expiry"),

    // Emergency contact
    emergencyContactName: varchar("emergency_contact_name", { length: 255 }),
    emergencyContactRelationship: varchar("emergency_contact_relationship", {
      length: 100,
    }),
    emergencyContactPhone: varchar("emergency_contact_phone", { length: 50 }),

    // System
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id),
    profilePhotoUrl: text("profile_photo_url"),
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
    index("hr_employees_org_id_idx").on(table.orgId),
    index("hr_employees_department_id_idx").on(table.departmentId),
    index("hr_employees_division_id_idx").on(table.divisionId),
    index("hr_employees_location_id_idx").on(table.locationId),
    index("hr_employees_reports_to_idx").on(table.reportsTo),
    index("hr_employees_employment_status_idx").on(table.employmentStatus),
    index("hr_employees_employee_number_idx").on(table.employeeNumber),
    unique("hr_employees_org_id_work_email_unique").on(
      table.orgId,
      table.workEmail,
    ),
    unique("hr_employees_org_id_employee_number_unique").on(
      table.orgId,
      table.employeeNumber,
    ),
  ],
);

// Relations — self-referencing reportsTo uses Drizzle relations
// (same pattern as departments.parentId)
export const employeesRelations = relations(employees, ({ one, many }) => ({
  organization: one(organizations, {
    fields: [employees.orgId],
    references: [organizations.id],
  }),
  department: one(departments, {
    fields: [employees.departmentId],
    references: [departments.id],
  }),
  division: one(divisions, {
    fields: [employees.divisionId],
    references: [divisions.id],
  }),
  location: one(locations, {
    fields: [employees.locationId],
    references: [locations.id],
  }),
  jobTitle: one(jobTitles, {
    fields: [employees.jobTitleId],
    references: [jobTitles.id],
  }),
  manager: one(employees, {
    fields: [employees.reportsTo],
    references: [employees.id],
    relationName: "employeeHierarchy",
  }),
  directReports: many(employees, {
    relationName: "employeeHierarchy",
  }),
}));
