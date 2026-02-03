"use server";

import { createAction } from "@/lib/actions";
import {
  db,
  onboardingTasks,
  onboardingSessions,
  notifications,
  employees,
} from "@poultry-pro/db";
import { eq, and, sql } from "drizzle-orm";
import { updateTaskStatusSchema } from "../schemas/onboarding";

export const updateTaskStatus = createAction(
  updateTaskStatusSchema,
  async (input, ctx) => {
    const { id, status, skippedReason, notes } = input;

    // Get the current task
    const [currentTask] = await db
      .select()
      .from(onboardingTasks)
      .where(
        and(
          eq(onboardingTasks.id, id),
          eq(onboardingTasks.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!currentTask) {
      throw new Error("Task not found");
    }

    const updateData: Record<string, unknown> = { status };

    if (status === "completed") {
      updateData.completedAt = new Date();
      updateData.completedBy = ctx.userId;
    } else if (status === "skipped" && skippedReason) {
      updateData.skippedReason = skippedReason;
    }

    if (notes !== undefined) {
      updateData.notes = notes;
    }

    // Update task and session progress in a transaction
    const result = await db.transaction(async (tx) => {
      const [task] = await tx
        .update(onboardingTasks)
        .set(updateData)
        .where(eq(onboardingTasks.id, id))
        .returning();

      // Recalculate completed tasks count
      if (
        status === "completed" ||
        status === "skipped" ||
        currentTask.status === "completed" ||
        currentTask.status === "skipped"
      ) {
        const [counts] = await tx
          .select({
            completed: sql<number>`count(*) FILTER (WHERE status = 'completed')::int`,
            total: sql<number>`count(*)::int`,
          })
          .from(onboardingTasks)
          .where(eq(onboardingTasks.sessionId, currentTask.sessionId));

        const completedCount = counts?.completed ?? 0;
        const totalCount = counts?.total ?? 0;

        const sessionUpdate: Record<string, unknown> = {
          completedTasks: completedCount,
          totalTasks: totalCount,
          updatedBy: ctx.userId,
        };

        // Auto-complete session if all tasks are done
        if (completedCount >= totalCount && totalCount > 0) {
          sessionUpdate.status = "completed";
          sessionUpdate.completedDate = new Date().toISOString().split("T")[0];
        }

        await tx
          .update(onboardingSessions)
          .set(sessionUpdate)
          .where(eq(onboardingSessions.id, currentTask.sessionId));

        // If session completed, send notification
        if (completedCount >= totalCount && totalCount > 0) {
          const [session] = await tx
            .select({
              employeeId: onboardingSessions.employeeId,
              hrContactId: onboardingSessions.hrContactId,
            })
            .from(onboardingSessions)
            .where(eq(onboardingSessions.id, currentTask.sessionId))
            .limit(1);

          if (session) {
            const [emp] = await tx
              .select({
                firstName: employees.firstName,
                lastName: employees.lastName,
              })
              .from(employees)
              .where(eq(employees.id, session.employeeId))
              .limit(1);

            const empName = emp
              ? `${emp.firstName} ${emp.lastName}`
              : "Employee";

            // Notify HR contact that onboarding is complete
            if (session.hrContactId) {
              await tx.insert(notifications).values({
                recipientId: session.hrContactId,
                type: "onboarding_session_completed",
                title: "Onboarding completed",
                message: `${empName}'s onboarding has been completed.`,
                actionUrl: `/onboarding/sessions/${currentTask.sessionId}`,
                entityType: "onboarding_session",
                entityId: currentTask.sessionId,
                orgId: ctx.orgId,
                createdBy: ctx.userId,
              });
            }
          }
        }
      }

      // Notify that task was completed
      if (status === "completed" && currentTask.assignedToId) {
        const [session] = await tx
          .select({
            employeeId: onboardingSessions.employeeId,
            hrContactId: onboardingSessions.hrContactId,
          })
          .from(onboardingSessions)
          .where(eq(onboardingSessions.id, currentTask.sessionId))
          .limit(1);

        // Notify the HR contact that a task was completed
        if (session?.hrContactId && session.hrContactId !== ctx.userId) {
          await tx.insert(notifications).values({
            recipientId: session.hrContactId,
            type: "onboarding_task_completed",
            title: "Onboarding task completed",
            message: `Task "${currentTask.title}" has been completed.`,
            actionUrl: `/onboarding/sessions/${currentTask.sessionId}`,
            entityType: "onboarding_task",
            entityId: id,
            orgId: ctx.orgId,
            createdBy: ctx.userId,
          });
        }
      }

      return task;
    });

    return result;
  },
  { permission: "onboarding.update", revalidatePath: "/onboarding" },
);
