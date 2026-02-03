"use server";

import { z } from "zod";
import { createAction } from "@/lib/actions";
import { db, organizations } from "@poultry-pro/db";
import { eq, and, isNull } from "drizzle-orm";
import {
  organizationSettingsSchema,
  type OrganizationSettings,
} from "../schemas/organization";

const emptySchema = z.object({});

/** Default settings used when the JSONB column is null or empty. */
const DEFAULTS: OrganizationSettings = organizationSettingsSchema.parse({});

export const getSettings = createAction(
  emptySchema,
  async (_input, ctx) => {
    const [row] = await db
      .select({ settings: organizations.settings })
      .from(organizations)
      .where(
        and(eq(organizations.id, ctx.orgId), isNull(organizations.deleted_at)),
      )
      .limit(1);

    if (!row) {
      throw new Error("Organization not found");
    }

    // Merge stored values over defaults so missing keys get filled in
    const stored = (row.settings ?? {}) as Partial<OrganizationSettings>;
    return { ...DEFAULTS, ...stored };
  },
  { permission: "settings.read" },
);
