import { z } from "zod";

// Enum values matching Drizzle schema
const genderValues = [
  "male",
  "female",
  "non_binary",
  "other",
  "prefer_not_to_say",
] as const;

const maritalStatusValues = [
  "single",
  "married",
  "divorced",
  "widowed",
  "separated",
  "domestic_partnership",
] as const;

const employmentStatusValues = [
  "active",
  "inactive",
  "terminated",
  "on_leave",
  "suspended",
] as const;

const employmentTypeValues = [
  "full_time",
  "part_time",
  "contract",
  "temporary",
  "intern",
] as const;

const payFrequencyValues = [
  "weekly",
  "biweekly",
  "semi_monthly",
  "monthly",
  "annually",
] as const;

const payTypeValues = ["salary", "hourly", "commission", "piece_rate"] as const;

/** Reusable UUID validator */
const uuidSchema = z.string().uuid();

/** Optional UUID (nullable FK) */
const optionalUuid = z.string().uuid().nullish();

/** Date string in YYYY-MM-DD format */
const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

// ---------------------------------------------------------------------------
// Create Employee
// ---------------------------------------------------------------------------

export const createEmployeeSchema = z.object({
  // Required fields
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  workEmail: z.string().email().max(255),
  employeeNumber: z.string().max(50).optional().default(""),
  hireDate: dateString,

  // Optional personal
  middleName: z.string().max(100).nullish(),
  preferredName: z.string().max(100).nullish(),
  dateOfBirth: dateString.nullish(),
  gender: z.enum(genderValues).nullish(),
  maritalStatus: z.enum(maritalStatusValues).nullish(),
  nationality: z.string().max(100).nullish(),

  // Optional contact
  personalEmail: z.string().email().max(255).nullish(),
  personalPhone: z.string().max(50).nullish(),
  workPhone: z.string().max(50).nullish(),
  mobilePhone: z.string().max(50).nullish(),

  // Optional employment
  originalHireDate: dateString.nullish(),
  employmentStatus: z.enum(employmentStatusValues).default("active"),
  employmentType: z.enum(employmentTypeValues).default("full_time"),

  // Optional job
  jobTitleId: optionalUuid,
  departmentId: optionalUuid,
  divisionId: optionalUuid,
  locationId: optionalUuid,
  reportsTo: optionalUuid,

  // Optional compensation
  salaryAmount: z.string().regex(/^\d+(\.\d{1,2})?$/).nullish(),
  salaryCurrency: z.string().length(3).default("BBD"),
  payFrequency: z.enum(payFrequencyValues).nullish(),
  payType: z.enum(payTypeValues).nullish(),

  // Optional Barbados-specific
  nationalId: z.string().max(50).nullish(),
  nisNumber: z.string().max(50).nullish(),
  taxId: z.string().max(50).nullish(),
  workPermitNumber: z.string().max(100).nullish(),
  workPermitExpiry: dateString.nullish(),

  // Optional emergency contact
  emergencyContactName: z.string().max(255).nullish(),
  emergencyContactRelationship: z.string().max(100).nullish(),
  emergencyContactPhone: z.string().max(50).nullish(),

  // Optional system
  profilePhotoUrl: z.string().url().nullish(),
});

export type CreateEmployeeInput = z.infer<typeof createEmployeeSchema>;

// ---------------------------------------------------------------------------
// Update Employee
// ---------------------------------------------------------------------------

export const updateEmployeeSchema = createEmployeeSchema.partial().extend({
  id: uuidSchema,
  /** Optional reason for the change (recorded in employment history). */
  reason: z.string().max(500).nullish(),
});

export type UpdateEmployeeInput = z.infer<typeof updateEmployeeSchema>;

// ---------------------------------------------------------------------------
// Get Employee
// ---------------------------------------------------------------------------

export const getEmployeeSchema = z.object({
  id: uuidSchema,
});

export type GetEmployeeInput = z.infer<typeof getEmployeeSchema>;

// ---------------------------------------------------------------------------
// Delete Employee (soft delete)
// ---------------------------------------------------------------------------

export const deleteEmployeeSchema = z.object({
  id: uuidSchema,
});

export type DeleteEmployeeInput = z.infer<typeof deleteEmployeeSchema>;

// ---------------------------------------------------------------------------
// List Employees (pagination + filters)
// ---------------------------------------------------------------------------

export const listEmployeesSchema = z.object({
  // Pagination
  limit: z.number().int().min(1).max(100).default(20),
  offset: z.number().int().min(0).default(0),

  // Search (name or email)
  search: z.string().max(255).nullish(),

  // Filters
  departmentId: optionalUuid,
  divisionId: optionalUuid,
  locationId: optionalUuid,
  employmentStatus: z.enum(employmentStatusValues).nullish(),
  employmentType: z.enum(employmentTypeValues).nullish(),

  // Sorting
  sortBy: z
    .enum(["firstName", "lastName", "hireDate", "employeeNumber", "departmentId"])
    .default("lastName"),
  sortOrder: z.enum(["asc", "desc"]).default("asc"),
});

export type ListEmployeesInput = z.infer<typeof listEmployeesSchema>;
