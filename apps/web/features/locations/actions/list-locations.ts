"use server";

import { createAction } from "@/lib/actions";
import { db, locations, employees } from "@poultry-pro/db";
import { eq, and, or, ilike, isNull, asc, desc, sql } from "drizzle-orm";
import { listLocationsSchema } from "../schemas/location";

/** Row returned by the list action */
export interface LocationListRow {
  id: string;
  name: string;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  parish: string | null;
  postalCode: string | null;
  country: string;
  phone: string | null;
  timezone: string;
  isHeadquarters: boolean;
  isActive: boolean;
  employeeCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export const listLocations = createAction(
  listLocationsSchema,
  async (input, ctx) => {
    const { limit, offset, search, isActive, sortBy, sortOrder } = input;

    // Build WHERE conditions
    const conditions = [
      eq(locations.orgId, ctx.orgId),
      isNull(locations.deletedAt),
    ];

    if (search) {
      conditions.push(
        or(
          ilike(locations.name, `%${search}%`),
          ilike(locations.city, `%${search}%`),
          ilike(locations.parish, `%${search}%`),
        )!,
      );
    }

    if (isActive !== null && isActive !== undefined) {
      conditions.push(eq(locations.isActive, isActive));
    }

    const where = and(...conditions);

    // Resolve sort column
    const sortColumn = locations[sortBy] ?? locations.name;
    const orderFn = sortOrder === "desc" ? desc : asc;

    // Fetch data + total count in parallel
    const [data, [countResult]] = await Promise.all([
      db
        .select({
          id: locations.id,
          name: locations.name,
          addressLine1: locations.addressLine1,
          addressLine2: locations.addressLine2,
          city: locations.city,
          parish: locations.parish,
          postalCode: locations.postalCode,
          country: locations.country,
          phone: locations.phone,
          timezone: locations.timezone,
          isHeadquarters: locations.isHeadquarters,
          isActive: locations.isActive,
          employeeCount:
            sql<number>`(SELECT count(*)::int FROM hr_employees e WHERE e.location_id = ${locations.id} AND e.org_id = ${ctx.orgId} AND e.deleted_at IS NULL)`,
          createdAt: locations.createdAt,
          updatedAt: locations.updatedAt,
        })
        .from(locations)
        .where(where)
        .orderBy(orderFn(sortColumn))
        .limit(limit)
        .offset(offset),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(locations)
        .where(where),
    ]);

    const rows: LocationListRow[] = data.map((d) => ({
      id: d.id,
      name: d.name,
      addressLine1: d.addressLine1,
      addressLine2: d.addressLine2,
      city: d.city,
      parish: d.parish,
      postalCode: d.postalCode,
      country: d.country,
      phone: d.phone,
      timezone: d.timezone,
      isHeadquarters: d.isHeadquarters,
      isActive: d.isActive,
      employeeCount: d.employeeCount,
      createdAt: d.createdAt,
      updatedAt: d.updatedAt,
    }));

    return {
      data: rows,
      pagination: {
        total: countResult?.count ?? 0,
        limit,
        offset,
        hasMore: offset + limit < (countResult?.count ?? 0),
      },
    };
  },
  { permission: "hr_locations.read" },
);
