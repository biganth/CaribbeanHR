"use server";

import { createAction } from "@/lib/actions";
import { db, organizations } from "@poultry-pro/db";
import { eq, and, isNull } from "drizzle-orm";
import {
  updateSettingsSchema,
  organizationSettingsSchema,
  type OrganizationSettings,
} from "../schemas/organization";

/** Default settings used when the JSONB column is null or empty. */
const DEFAULTS: OrganizationSettings = organizationSettingsSchema.parse({});

export const updateSettings = createAction(
  updateSettingsSchema,
  async (input, ctx) => {
    // Fetch current settings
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

    // Merge: defaults ← existing ← new input
    const existing = (row.settings ?? {}) as Partial<OrganizationSettings>;
    const merged: OrganizationSettings = {
      ...DEFAULTS,
      ...existing,
      ...input,
    };

    const [updated] = await db
      .update(organizations)
      .set({
        settings: merged,
        updated_by: ctx.userId,
      })
      .where(eq(organizations.id, ctx.orgId))
      .returning();

    // Return the merged settings object (not the full org row)
    return (updated.settings ?? merged) as OrganizationSettings;
  },
  { permission: "settings.update", revalidatePath: "/settings" },
);
