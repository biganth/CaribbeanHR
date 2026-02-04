"use server";

import { createAction } from "@/lib/actions";
import { db, directoryPrivacy } from "@poultry-pro/db";
import { eq, and } from "drizzle-orm";
import {
  getPrivacySettingsSchema,
  updatePrivacySettingsSchema,
} from "../schemas/directory";

export const getPrivacySettings = createAction(
  getPrivacySettingsSchema,
  async (_input, ctx) => {
    if (!ctx.employeeId) {
      throw new Error("No employee record linked to your account");
    }

    const [row] = await db
      .select({
        showPersonalEmail: directoryPrivacy.showPersonalEmail,
        showPersonalPhone: directoryPrivacy.showPersonalPhone,
        showMobilePhone: directoryPrivacy.showMobilePhone,
        showBirthday: directoryPrivacy.showBirthday,
        showWorkAnniversary: directoryPrivacy.showWorkAnniversary,
      })
      .from(directoryPrivacy)
      .where(
        and(
          eq(directoryPrivacy.employeeId, ctx.employeeId),
          eq(directoryPrivacy.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    // Return existing settings or defaults
    return (
      row ?? {
        showPersonalEmail: false,
        showPersonalPhone: false,
        showMobilePhone: true,
        showBirthday: true,
        showWorkAnniversary: true,
      }
    );
  },
);

export const updatePrivacySettings = createAction(
  updatePrivacySettingsSchema,
  async (input, ctx) => {
    if (!ctx.employeeId) {
      throw new Error("No employee record linked to your account");
    }

    // Upsert — create default row if it doesn't exist, otherwise update
    const [existing] = await db
      .select({ id: directoryPrivacy.id })
      .from(directoryPrivacy)
      .where(
        and(
          eq(directoryPrivacy.employeeId, ctx.employeeId),
          eq(directoryPrivacy.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (existing) {
      await db
        .update(directoryPrivacy)
        .set(input)
        .where(eq(directoryPrivacy.id, existing.id));
    } else {
      await db.insert(directoryPrivacy).values({
        employeeId: ctx.employeeId,
        orgId: ctx.orgId,
        ...input,
      });
    }

    return input;
  },
  { revalidatePath: "/portal/settings/privacy" },
);
