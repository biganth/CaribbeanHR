import { z } from "zod";

// ---------------------------------------------------------------------------
// Enum values matching Drizzle pgEnum definitions
// ---------------------------------------------------------------------------

const policyTypeValues = [
  "vacation",
  "sick",
  "personal",
  "bereavement",
  "maternity",
  "paternity",
  "unpaid",
  "public_holiday",
  "compensatory",
  "other",
] as const;

const accrualTypeValues = [
  "none",
  "annual",
  "monthly",
  "bi_weekly",
  "weekly",
  "per_pay_period",
  "hours_worked",
] as const;

const accrualUnitValues = ["days", "hours"] as const;

const accrualStartDateValues = [
  "hire_date",
  "calendar_year",
  "fiscal_year",
  "custom",
] as const;

const timeOffRequestStatusValues = [
  "draft",
  "pending",
  "approved",
  "denied",
  "cancelled",
  "withdrawn",
] as const;

const dayPortionValues = ["full", "first_half", "second_half"] as const;

const adjustmentTypeValues = [
  "manual",
  "accrual",
  "carryover",
  "expiry",
  "correction",
  "payout",
] as const;

const approvalActionValues = [
  "submitted",
  "approved",
  "denied",
  "cancelled",
  "withdrawn",
  "escalated",
  "delegated",
] as const;

// ---------------------------------------------------------------------------
// Reusable validators
// ---------------------------------------------------------------------------

/** Reusable UUID validator */
const uuidSchema = z.string().uuid();

/** Optional UUID (nullable FK) */
const optionalUuid = z.string().uuid().nullish();

/** Date string in YYYY-MM-DD format */
const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

// ---------------------------------------------------------------------------
// Policies — Create
// ---------------------------------------------------------------------------

export const createPolicySchema = z.object({
  // Identity
  name: z.string().min(1).max(255),
  code: z.string().min(1).max(50),
  description: z.string().nullish(),

  // Policy Configuration
  policyType: z.enum(policyTypeValues),

  // Accrual Settings
  accrualType: z.enum(accrualTypeValues).default("none"),
  accrualAmount: z
    .string()
    .regex(/^\d+(\.\d{1,4})?$/)
    .default("0"),
  accrualUnit: z.enum(accrualUnitValues).default("days"),
  accrualStartDate: z.enum(accrualStartDateValues).nullish(),

  // Limits
  maxBalance: z
    .string()
    .regex(/^\d+(\.\d{1,4})?$/)
    .nullish(),
  maxCarryover: z
    .string()
    .regex(/^\d+(\.\d{1,4})?$/)
    .nullish(),
  carryoverExpiryMonths: z.number().int().min(0).nullish(),
  minIncrement: z
    .string()
    .regex(/^\d+(\.\d{1,4})?$/)
    .default("0.5"),

  // Waiting Period
  waitingPeriodDays: z.number().int().min(0).default(0),

  // Request Settings
  requiresApproval: z.boolean().default(true),
  requiresDocumentation: z.boolean().default(false),
  minNoticeDays: z.number().int().min(0).nullish(),
  maxConsecutiveDays: z.number().int().min(1).nullish(),

  // Pay Settings
  isPaid: z.boolean().default(true),
  payPercentage: z
    .string()
    .regex(/^\d+(\.\d{1,4})?$/)
    .default("100.00"),

  // Barbados Specific
  isStatutory: z.boolean().default(false),
  statutoryMinimum: z
    .string()
    .regex(/^\d+(\.\d{1,4})?$/)
    .nullish(),

  // Display
  colorHex: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/)
    .default("#3B82F6"),
  displayOrder: z.number().int().min(0).default(0),
  isActive: z.boolean().default(true),
});

export type CreatePolicyInput = z.infer<typeof createPolicySchema>;

// ---------------------------------------------------------------------------
// Policies — Update
// ---------------------------------------------------------------------------

export const updatePolicySchema = createPolicySchema.partial().extend({
  id: uuidSchema,
});

export type UpdatePolicyInput = z.infer<typeof updatePolicySchema>;

// ---------------------------------------------------------------------------
// Policies — List (pagination + filters)
// ---------------------------------------------------------------------------

export const listPoliciesSchema = z.object({
  // Pagination
  limit: z.number().int().min(1).max(100).default(20),
  offset: z.number().int().min(0).default(0),

  // Search
  search: z.string().max(255).nullish(),

  // Filters
  policyType: z.enum(policyTypeValues).nullish(),
  isActive: z.boolean().nullish(),

  // Sorting
  sortBy: z
    .enum(["name", "policyType", "displayOrder", "createdAt"])
    .default("displayOrder"),
  sortOrder: z.enum(["asc", "desc"]).default("asc"),
});

export type ListPoliciesInput = z.infer<typeof listPoliciesSchema>;

// ---------------------------------------------------------------------------
// Policies — Get
// ---------------------------------------------------------------------------

export const getPolicySchema = z.object({
  id: uuidSchema,
});

export type GetPolicyInput = z.infer<typeof getPolicySchema>;

// ---------------------------------------------------------------------------
// Policies — Delete
// ---------------------------------------------------------------------------

export const deletePolicySchema = z.object({
  id: uuidSchema,
});

export type DeletePolicyInput = z.infer<typeof deletePolicySchema>;

// ---------------------------------------------------------------------------
// Requests — Get
// ---------------------------------------------------------------------------

export const getRequestSchema = z.object({
  id: uuidSchema,
});

export type GetRequestInput = z.infer<typeof getRequestSchema>;

// ---------------------------------------------------------------------------
// Public Holidays — Delete
// ---------------------------------------------------------------------------

export const deleteHolidaySchema = z.object({
  id: uuidSchema,
});

export type DeleteHolidayInput = z.infer<typeof deleteHolidaySchema>;

// ---------------------------------------------------------------------------
// Requests — Create
// ---------------------------------------------------------------------------

export const createRequestSchema = z.object({
  employeeId: uuidSchema,
  policyId: uuidSchema,
  startDate: dateString,
  endDate: dateString,
  startHalf: z.enum(dayPortionValues).default("full"),
  endHalf: z.enum(dayPortionValues).default("full"),
  totalDays: z.string().regex(/^\d+(\.\d{1,4})?$/),
  employeeNotes: z.string().nullish(),
});

export type CreateRequestInput = z.infer<typeof createRequestSchema>;

// ---------------------------------------------------------------------------
// Requests — Update Status (approve / deny / cancel / withdraw)
// ---------------------------------------------------------------------------

export const updateRequestStatusSchema = z.object({
  id: uuidSchema,
  status: z.enum(timeOffRequestStatusValues),
  notes: z.string().nullish(),
});

export type UpdateRequestStatusInput = z.infer<
  typeof updateRequestStatusSchema
>;

// ---------------------------------------------------------------------------
// Requests — List (pagination + filters)
// ---------------------------------------------------------------------------

export const listRequestsSchema = z.object({
  // Pagination
  limit: z.number().int().min(1).max(100).default(20),
  offset: z.number().int().min(0).default(0),

  // Filters
  employeeId: optionalUuid,
  policyId: optionalUuid,
  status: z.enum(timeOffRequestStatusValues).nullish(),
  startDate: dateString.nullish(),
  endDate: dateString.nullish(),

  // Sorting
  sortBy: z
    .enum(["startDate", "endDate", "status", "createdAt"])
    .default("startDate"),
  sortOrder: z.enum(["asc", "desc"]).default("desc"),
});

export type ListRequestsInput = z.infer<typeof listRequestsSchema>;

// ---------------------------------------------------------------------------
// Balances — Get
// ---------------------------------------------------------------------------

export const getBalancesSchema = z.object({
  employeeId: uuidSchema,
  year: z.number().int().min(2000).max(2100),
});

export type GetBalancesInput = z.infer<typeof getBalancesSchema>;

// ---------------------------------------------------------------------------
// Balances — Adjust
// ---------------------------------------------------------------------------

export const adjustBalanceSchema = z.object({
  balanceId: uuidSchema,
  adjustmentType: z.enum(adjustmentTypeValues),
  amount: z.string().regex(/^\d+(\.\d{1,4})?$/),
  reason: z.string().nullish(),
  effectiveDate: dateString,
});

export type AdjustBalanceInput = z.infer<typeof adjustBalanceSchema>;

// ---------------------------------------------------------------------------
// Public Holidays — Create
// ---------------------------------------------------------------------------

export const createHolidaySchema = z.object({
  name: z.string().min(1).max(255),
  date: dateString,
  year: z.number().int().min(2000).max(2100),
  isObserved: z.boolean().default(true),
  observedDate: dateString.nullish(),
  country: z.string().max(100).default("Barbados"),
  isMandatory: z.boolean().default(true),
});

export type CreateHolidayInput = z.infer<typeof createHolidaySchema>;

// ---------------------------------------------------------------------------
// Public Holidays — Update
// ---------------------------------------------------------------------------

export const updateHolidaySchema = createHolidaySchema.partial().extend({
  id: uuidSchema,
});

export type UpdateHolidayInput = z.infer<typeof updateHolidaySchema>;

// ---------------------------------------------------------------------------
// Public Holidays — List
// ---------------------------------------------------------------------------

export const listHolidaysSchema = z.object({
  year: z.number().int().min(2000).max(2100).nullish(),
  country: z.string().max(100).nullish(),
});

export type ListHolidaysInput = z.infer<typeof listHolidaysSchema>;

// ---------------------------------------------------------------------------
// Calendar — Get
// ---------------------------------------------------------------------------

export const getCalendarSchema = z.object({
  startDate: dateString,
  endDate: dateString,
  departmentId: optionalUuid,
});

export type GetCalendarInput = z.infer<typeof getCalendarSchema>;
