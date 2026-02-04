import { z } from "zod";

// ---------------------------------------------------------------------------
// Search Directory
// ---------------------------------------------------------------------------

export const searchDirectorySchema = z.object({
  // Pagination
  limit: z.number().int().min(1).max(100).default(24),
  offset: z.number().int().min(0).default(0),

  // Search (name, email, job title)
  search: z.string().max(255).nullish(),

  // Filters
  departmentId: z.string().uuid().nullish(),
  locationId: z.string().uuid().nullish(),
});

export type SearchDirectoryInput = z.infer<typeof searchDirectorySchema>;

// ---------------------------------------------------------------------------
// Privacy Settings
// ---------------------------------------------------------------------------

export const getPrivacySettingsSchema = z.object({});

export const updatePrivacySettingsSchema = z.object({
  showPersonalEmail: z.boolean(),
  showPersonalPhone: z.boolean(),
  showMobilePhone: z.boolean(),
  showBirthday: z.boolean(),
  showWorkAnniversary: z.boolean(),
});

export type UpdatePrivacySettingsInput = z.infer<
  typeof updatePrivacySettingsSchema
>;
