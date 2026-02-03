"use server";

import { createAction } from "@/lib/actions";
import { db, onboardingTemplates, onboardingSessions } from "@poultry-pro/db";
import { eq, and, sql } from "drizzle-orm";
import { deleteTemplateSchema } from "../schemas/onboarding";

export const deleteTemplate = createAction(
  deleteTemplateSchema,
  async (input, ctx) => {
    // Check if any active sessions reference this template
    const [sessionCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(onboardingSessions)
      .where(
        and(
          eq(onboardingSessions.templateId, input.id),
          eq(onboardingSessions.orgId, ctx.orgId),
        ),
      );

    if (sessionCount && sessionCount.count > 0) {
      throw new Error(
        `Cannot delete: ${sessionCount.count} onboarding session(s) use this template`,
      );
    }

    // Soft delete
    const [template] = await db
      .update(onboardingTemplates)
      .set({
        deletedAt: new Date(),
        updatedBy: ctx.userId,
      })
      .where(
        and(
          eq(onboardingTemplates.id, input.id),
          eq(onboardingTemplates.orgId, ctx.orgId),
        ),
      )
      .returning();

    if (!template) {
      throw new Error("Template not found");
    }

    return template;
  },
  { permission: "onboarding.delete", revalidatePath: "/onboarding" },
);
