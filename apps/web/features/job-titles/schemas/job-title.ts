import { z } from "zod";

/** Reusable UUID validator */
const uuidSchema = z.string().uuid();

/** Optional UUID (nullable FK) */
const optionalUuid = z.string().uuid().nullish();

// ---------------------------------------------------------------------------
// Create Job Title
// ---------------------------------------------------------------------------

export const createJobTitleSchema = z.object({
  title: z.string().min(1).max(255),
  description: z.string().nullish(),
  payGrade: z.string().nullish(),
  minSalary: z.string().regex(/^\d+(\.\d{1,2})?$/, "Must be a valid amount"),
  maxSalary: z.string().regex(/^\d+(\.\d{1,2})?$/, "Must be a valid amount"),
  currency: z.string().length(3).default("BBD"),
  departmentId: optionalUuid,
  isActive: z.boolean().default(true),
});

export type CreateJobTitleInput = z.infer<typeof createJobTitleSchema>;

// ---------------------------------------------------------------------------
// Update Job Title
// ---------------------------------------------------------------------------

export const updateJobTitleSchema = createJobTitleSchema.partial().extend({
  id: uuidSchema,
});

export type UpdateJobTitleInput = z.infer<typeof updateJobTitleSchema>;

// ---------------------------------------------------------------------------
// Get Job Title
// ---------------------------------------------------------------------------

export const getJobTitleSchema = z.object({
  id: uuidSchema,
});

export type GetJobTitleInput = z.infer<typeof getJobTitleSchema>;

// ---------------------------------------------------------------------------
// Delete Job Title (soft delete)
// ---------------------------------------------------------------------------

export const deleteJobTitleSchema = z.object({
  id: uuidSchema,
});

export type DeleteJobTitleInput = z.infer<typeof deleteJobTitleSchema>;

// ---------------------------------------------------------------------------
// List Job Titles (pagination + filters)
// ---------------------------------------------------------------------------

export const listJobTitlesSchema = z.object({
  // Pagination
  limit: z.number().int().min(1).max(100).default(50),
  offset: z.number().int().min(0).default(0),

  // Search (title)
  search: z.string().max(255).nullish(),

  // Filters
  isActive: z.boolean().nullish(),
  departmentId: optionalUuid,

  // Sorting
  sortBy: z.enum(["title", "minSalary", "createdAt"]).default("title"),
  sortOrder: z.enum(["asc", "desc"]).default("asc"),
});

export type ListJobTitlesInput = z.infer<typeof listJobTitlesSchema>;
