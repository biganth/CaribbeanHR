import { z } from "zod";

/** Reusable UUID validator */
const uuidSchema = z.string().uuid();

// ---------------------------------------------------------------------------
// Create Location
// ---------------------------------------------------------------------------

export const createLocationSchema = z.object({
  name: z.string().min(1).max(255),
  addressLine1: z.string().max(255).nullish(),
  addressLine2: z.string().max(255).nullish(),
  city: z.string().max(100).nullish(),
  parish: z.string().max(100).nullish(),
  postalCode: z.string().max(20).nullish(),
  country: z.string().max(100).default("Barbados"),
  phone: z.string().max(50).nullish(),
  timezone: z.string().max(100).default("America/Barbados"),
  isHeadquarters: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

export type CreateLocationInput = z.infer<typeof createLocationSchema>;

// ---------------------------------------------------------------------------
// Update Location
// ---------------------------------------------------------------------------

export const updateLocationSchema = createLocationSchema.partial().extend({
  id: uuidSchema,
});

export type UpdateLocationInput = z.infer<typeof updateLocationSchema>;

// ---------------------------------------------------------------------------
// Delete Location (soft delete)
// ---------------------------------------------------------------------------

export const deleteLocationSchema = z.object({
  id: uuidSchema,
});

export type DeleteLocationInput = z.infer<typeof deleteLocationSchema>;

// ---------------------------------------------------------------------------
// List Locations (pagination + filters)
// ---------------------------------------------------------------------------

export const listLocationsSchema = z.object({
  // Pagination
  limit: z.number().int().min(1).max(100).default(50),
  offset: z.number().int().min(0).default(0),

  // Search (name, city, parish)
  search: z.string().max(255).nullish(),

  // Filters
  isActive: z.boolean().nullish(),

  // Sorting
  sortBy: z.enum(["name", "city", "parish", "createdAt"]).default("name"),
  sortOrder: z.enum(["asc", "desc"]).default("asc"),
});

export type ListLocationsInput = z.infer<typeof listLocationsSchema>;
