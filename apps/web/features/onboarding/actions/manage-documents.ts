"use server";

import { createAction } from "@/lib/actions";
import { db, onboardingTaskDocuments } from "@poultry-pro/db";
import { eq, and } from "drizzle-orm";
import {
  uploadTaskDocumentSchema,
  deleteTaskDocumentSchema,
} from "../schemas/onboarding";

export const uploadTaskDocument = createAction(
  uploadTaskDocumentSchema,
  async (input, ctx) => {
    const [doc] = await db
      .insert(onboardingTaskDocuments)
      .values({
        taskId: input.taskId,
        sessionId: input.sessionId,
        fileName: input.fileName,
        fileType: input.fileType || null,
        fileSize: input.fileSize || null,
        storagePath: input.storagePath,
        orgId: ctx.orgId,
        uploadedBy: ctx.userId,
      })
      .returning();

    return doc;
  },
  { permission: "onboarding.update", revalidatePath: "/onboarding" },
);

export const deleteTaskDocument = createAction(
  deleteTaskDocumentSchema,
  async (input, ctx) => {
    const [doc] = await db
      .delete(onboardingTaskDocuments)
      .where(
        and(
          eq(onboardingTaskDocuments.id, input.id),
          eq(onboardingTaskDocuments.orgId, ctx.orgId),
        ),
      )
      .returning();

    if (!doc) {
      throw new Error("Document not found");
    }

    return doc;
  },
  { permission: "onboarding.delete", revalidatePath: "/onboarding" },
);
