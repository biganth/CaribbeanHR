"use server";

import { createAction } from "@/lib/actions";
import { db, onboardingTaskTemplates } from "@poultry-pro/db";
import { eq, and } from "drizzle-orm";
import {
  createTaskTemplateSchema,
  updateTaskTemplateSchema,
  deleteTaskTemplateSchema,
  reorderTaskTemplatesSchema,
} from "../schemas/onboarding";

export const createTaskTemplate = createAction(
  createTaskTemplateSchema,
  async (input, ctx) => {
    const [task] = await db
      .insert(onboardingTaskTemplates)
      .values({
        ...input,
        orgId: ctx.orgId,
      })
      .returning();

    return task;
  },
  { permission: "onboarding.create", revalidatePath: "/onboarding" },
);

export const updateTaskTemplate = createAction(
  updateTaskTemplateSchema,
  async (input, ctx) => {
    const { id, ...data } = input;

    const [task] = await db
      .update(onboardingTaskTemplates)
      .set(data)
      .where(
        and(
          eq(onboardingTaskTemplates.id, id),
          eq(onboardingTaskTemplates.orgId, ctx.orgId),
        ),
      )
      .returning();

    if (!task) {
      throw new Error("Task template not found");
    }

    return task;
  },
  { permission: "onboarding.update", revalidatePath: "/onboarding" },
);

export const deleteTaskTemplate = createAction(
  deleteTaskTemplateSchema,
  async (input, ctx) => {
    const [task] = await db
      .delete(onboardingTaskTemplates)
      .where(
        and(
          eq(onboardingTaskTemplates.id, input.id),
          eq(onboardingTaskTemplates.orgId, ctx.orgId),
        ),
      )
      .returning();

    if (!task) {
      throw new Error("Task template not found");
    }

    return task;
  },
  { permission: "onboarding.delete", revalidatePath: "/onboarding" },
);

export const reorderTaskTemplates = createAction(
  reorderTaskTemplatesSchema,
  async (input, ctx) => {
    await db.transaction(async (tx) => {
      for (let i = 0; i < input.taskIds.length; i++) {
        await tx
          .update(onboardingTaskTemplates)
          .set({ sortOrder: i })
          .where(
            and(
              eq(onboardingTaskTemplates.id, input.taskIds[i]),
              eq(onboardingTaskTemplates.templateId, input.templateId),
              eq(onboardingTaskTemplates.orgId, ctx.orgId),
            ),
          );
      }
    });

    return { success: true };
  },
  { permission: "onboarding.update", revalidatePath: "/onboarding" },
);
