import { z } from "zod";

// ---------------------------------------------------------------------------
// Update Organization (discrete columns)
// ---------------------------------------------------------------------------

export const updateOrganizationSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  domain: z.string().max(255).nullish(),
  logo_url: z.string().url().nullish(),

  // Address
  address_line_1: z.string().max(255).nullish(),
  address_line_2: z.string().max(255).nullish(),
  city: z.string().max(100).nullish(),
  state_province: z.string().max(100).nullish(),
  country: z.string().max(100).nullish(),
  postal_code: z.string().max(20).nullish(),

  // Contact
  phone: z.string().max(50).nullish(),
  email: z.string().email().max(255).nullish(),

  // Settings (discrete columns)
  timezone: z.string().min(1).max(100).optional(),
  currency: z.string().length(3).optional(),
});

export type UpdateOrganizationInput = z.infer<typeof updateOrganizationSchema>;

// ---------------------------------------------------------------------------
// Organization Settings (JSONB)
// ---------------------------------------------------------------------------

export const organizationSettingsSchema = z.object({
  date_format: z
    .enum(["DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"])
    .default("DD/MM/YYYY"),
  time_format: z.enum(["12h", "24h"]).default("12h"),
  fiscal_year_start: z.number().int().min(1).max(12).default(1),
  allowed_domains: z.array(z.string().min(1).max(255)).default([]),
  employee_number_prefix: z.string().min(1).max(20).default("EMP"),
  employee_number_next_seq: z.number().int().min(1).default(1),
  employee_number_padding: z.number().int().min(1).max(10).default(4),
});

export type OrganizationSettings = z.infer<typeof organizationSettingsSchema>;

// ---------------------------------------------------------------------------
// Update Settings (all fields optional — partial merge)
// ---------------------------------------------------------------------------

export const updateSettingsSchema = organizationSettingsSchema.partial();

export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;
