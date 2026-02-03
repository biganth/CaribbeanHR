"use server";

import { createAction } from "@/lib/actions";
import {
  db,
  onboardingTemplates,
  onboardingTaskTemplates,
  departments,
} from "@poultry-pro/db";
import { eq, and, isNull, asc } from "drizzle-orm";
import { getTemplateSchema } from "../schemas/onboarding";

export const getTemplate = createAction(
  getTemplateSchema,
  async (input, ctx) => {
    const [template] = await db
      .select({
        id: onboardingTemplates.id,
        name: onboardingTemplates.name,
        code: onboardingTemplates.code,
        description: onboardingTemplates.description,
        departmentId: onboardingTemplates.departmentId,
        employmentType: onboardingTemplates.employmentType,
        estimatedDurationDays: onboardingTemplates.estimatedDurationDays,
        isDefault: onboardingTemplates.isDefault,
        isActive: onboardingTemplates.isActive,
        orgId: onboardingTemplates.orgId,
        createdAt: onboardingTemplates.createdAt,
        updatedAt: onboardingTemplates.updatedAt,
        departmentName: departments.name,
      })
      .from(onboardingTemplates)
      .leftJoin(
        departments,
        eq(onboardingTemplates.departmentId, departments.id),
      )
      .where(
        and(
          eq(onboardingTemplates.id, input.id),
          eq(onboardingTemplates.orgId, ctx.orgId),
          isNull(onboardingTemplates.deletedAt),
        ),
      )
      .limit(1);

    if (!template) {
      throw new Error("Template not found");
    }

    // Fetch task templates
    const taskTemplates = await db
      .select()
      .from(onboardingTaskTemplates)
      .where(eq(onboardingTaskTemplates.templateId, input.id))
      .orderBy(
        asc(onboardingTaskTemplates.phase),
        asc(onboardingTaskTemplates.sortOrder),
      );

    return { ...template, taskTemplates };
  },
  { permission: "onboarding.read" },
);
