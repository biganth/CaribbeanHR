"use server";

import { createAction } from "@/lib/actions";
import { db, onboardingTemplates } from "@poultry-pro/db";
import { eq, and, isNull, ne } from "drizzle-orm";
import { updateTemplateSchema } from "../schemas/onboarding";

export const updateTemplate = createAction(
  updateTemplateSchema,
  async (input, ctx) => {
    const { id, ...data } = input;

    // If code is being updated, check for duplicates
    if (data.code) {
      const [existing] = await db
        .select({ id: onboardingTemplates.id })
        .from(onboardingTemplates)
        .where(
          and(
            eq(onboardingTemplates.orgId, ctx.orgId),
            eq(onboardingTemplates.code, data.code),
            ne(onboardingTemplates.id, id),
            isNull(onboardingTemplates.deletedAt),
          ),
        )
        .limit(1);

      if (existing) {
        throw new Error("A template with this code already exists");
      }
    }

    const [template] = await db
      .update(onboardingTemplates)
      .set({
        ...data,
        updatedBy: ctx.userId,
      })
      .where(
        and(
          eq(onboardingTemplates.id, id),
          eq(onboardingTemplates.orgId, ctx.orgId),
        ),
      )
      .returning();

    if (!template) {
      throw new Error("Template not found");
    }

    return template;
  },
  { permission: "onboarding.update", revalidatePath: "/onboarding" },
);
