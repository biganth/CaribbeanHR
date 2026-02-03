"use server";

import { createAction } from "@/lib/actions";
import { db, onboardingChecklistItems } from "@poultry-pro/db";
import { eq, and } from "drizzle-orm";
import {
  addChecklistItemSchema,
  toggleChecklistItemSchema,
  deleteChecklistItemSchema,
} from "../schemas/onboarding";

export const addChecklistItem = createAction(
  addChecklistItemSchema,
  async (input, ctx) => {
    const [item] = await db
      .insert(onboardingChecklistItems)
      .values({
        sessionId: input.sessionId,
        label: input.label,
        sortOrder: input.sortOrder,
        orgId: ctx.orgId,
      })
      .returning();

    return item;
  },
  { permission: "onboarding.update", revalidatePath: "/onboarding" },
);

export const toggleChecklistItem = createAction(
  toggleChecklistItemSchema,
  async (input, ctx) => {
    const [item] = await db
      .update(onboardingChecklistItems)
      .set({
        isCompleted: input.isCompleted,
        completedAt: input.isCompleted ? new Date() : null,
        completedBy: input.isCompleted ? ctx.userId : null,
      })
      .where(
        and(
          eq(onboardingChecklistItems.id, input.id),
          eq(onboardingChecklistItems.orgId, ctx.orgId),
        ),
      )
      .returning();

    if (!item) {
      throw new Error("Checklist item not found");
    }

    return item;
  },
  { permission: "onboarding.update", revalidatePath: "/onboarding" },
);

export const deleteChecklistItem = createAction(
  deleteChecklistItemSchema,
  async (input, ctx) => {
    const [item] = await db
      .delete(onboardingChecklistItems)
      .where(
        and(
          eq(onboardingChecklistItems.id, input.id),
          eq(onboardingChecklistItems.orgId, ctx.orgId),
        ),
      )
      .returning();

    if (!item) {
      throw new Error("Checklist item not found");
    }

    return item;
  },
  { permission: "onboarding.delete", revalidatePath: "/onboarding" },
);
