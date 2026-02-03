"use server";

import { createAction } from "@/lib/actions";
import { db, onboardingTemplates } from "@poultry-pro/db";
import { eq, and, isNull } from "drizzle-orm";
import { createTemplateSchema } from "../schemas/onboarding";

export const createTemplate = createAction(
  createTemplateSchema,
  async (input, ctx) => {
    // Check for duplicate code within org
    const [existing] = await db
      .select({ id: onboardingTemplates.id })
      .from(onboardingTemplates)
      .where(
        and(
          eq(onboardingTemplates.orgId, ctx.orgId),
          eq(onboardingTemplates.code, input.code),
          isNull(onboardingTemplates.deletedAt),
        ),
      )
      .limit(1);

    if (existing) {
      throw new Error("A template with this code already exists");
    }

    const [template] = await db
      .insert(onboardingTemplates)
      .values({
        ...input,
        orgId: ctx.orgId,
        createdBy: ctx.userId,
        updatedBy: ctx.userId,
      })
      .returning();

    return template;
  },
  { permission: "onboarding.create", revalidatePath: "/onboarding" },
);
