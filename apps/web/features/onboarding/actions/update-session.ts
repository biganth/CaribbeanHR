"use server";

import { createAction } from "@/lib/actions";
import { db, onboardingSessions } from "@poultry-pro/db";
import { eq, and } from "drizzle-orm";
import { updateSessionSchema } from "../schemas/onboarding";

export const updateSession = createAction(
  updateSessionSchema,
  async (input, ctx) => {
    const { id, ...data } = input;

    const updateData: Record<string, unknown> = { updatedBy: ctx.userId };

    if (data.status !== undefined) updateData.status = data.status;
    if (data.expectedEndDate !== undefined)
      updateData.expectedEndDate = data.expectedEndDate;
    if (data.hrContactId !== undefined)
      updateData.hrContactId = data.hrContactId;
    if (data.buddyId !== undefined) updateData.buddyId = data.buddyId;
    if (data.notes !== undefined) updateData.notes = data.notes;

    if (data.status === "completed") {
      updateData.completedDate = new Date().toISOString().split("T")[0];
    }

    const [session] = await db
      .update(onboardingSessions)
      .set(updateData)
      .where(
        and(
          eq(onboardingSessions.id, id),
          eq(onboardingSessions.orgId, ctx.orgId),
        ),
      )
      .returning();

    if (!session) {
      throw new Error("Session not found");
    }

    return session;
  },
  { permission: "onboarding.update", revalidatePath: "/onboarding" },
);
