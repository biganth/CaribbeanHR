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
import { reassignTaskSchema, addAdHocTaskSchema } from "../schemas/onboarding";

export const reassignTask = createAction(
  reassignTaskSchema,
  async (input, ctx) => {
    const { id, assignedToId } = input;

    const [task] = await db
      .update(onboardingTasks)
      .set({ assignedToId })
      .where(
        and(
          eq(onboardingTasks.id, id),
          eq(onboardingTasks.orgId, ctx.orgId),
        ),
      )
      .returning();

    if (!task) {
      throw new Error("Task not found");
    }

    // Notify new assignee
    const [session] = await db
      .select({
        employeeId: onboardingSessions.employeeId,
      })
      .from(onboardingSessions)
      .where(eq(onboardingSessions.id, task.sessionId))
      .limit(1);

    if (session) {
      const [emp] = await db
        .select({
          firstName: employees.firstName,
          lastName: employees.lastName,
        })
        .from(employees)
        .where(eq(employees.id, session.employeeId))
        .limit(1);

      const empName = emp ? `${emp.firstName} ${emp.lastName}` : "an employee";

      await db.insert(notifications).values({
        recipientId: assignedToId,
        type: "onboarding_task_assigned",
        title: "Onboarding task reassigned to you",
        message: `You have been assigned the task "${task.title}" for onboarding ${empName}.`,
        actionUrl: `/onboarding/sessions/${task.sessionId}`,
        entityType: "onboarding_task",
        entityId: id,
        orgId: ctx.orgId,
        createdBy: ctx.userId,
      });
    }

    return task;
  },
  { permission: "onboarding.update", revalidatePath: "/onboarding" },
);

export const addAdHocTask = createAction(
  addAdHocTaskSchema,
  async (input, ctx) => {
    const result = await db.transaction(async (tx) => {
      const [task] = await tx
        .insert(onboardingTasks)
        .values({
          sessionId: input.sessionId,
          title: input.title,
          description: input.description || null,
          phase: input.phase,
          category: input.category,
          assignmentType: input.assignmentType,
          assignedToId: input.assignedToId || null,
          dueDate: input.dueDate || null,
          isMandatory: input.isMandatory ?? false,
          requiresDocumentUpload: input.requiresDocumentUpload ?? false,
          orgId: ctx.orgId,
        })
        .returning();

      // Update total task count on session
      const [counts] = await tx
        .select({ total: sql<number>`count(*)::int` })
        .from(onboardingTasks)
        .where(eq(onboardingTasks.sessionId, input.sessionId));

      await tx
        .update(onboardingSessions)
        .set({
          totalTasks: counts?.total ?? 0,
          updatedBy: ctx.userId,
        })
        .where(eq(onboardingSessions.id, input.sessionId));

      // Notify assignee
      if (input.assignedToId) {
        const [session] = await tx
          .select({
            employeeId: onboardingSessions.employeeId,
          })
          .from(onboardingSessions)
          .where(eq(onboardingSessions.id, input.sessionId))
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
            : "an employee";

          await tx.insert(notifications).values({
            recipientId: input.assignedToId,
            type: "onboarding_task_assigned",
            title: "New onboarding task assigned",
            message: `You have been assigned the task "${input.title}" for onboarding ${empName}.`,
            actionUrl: `/onboarding/sessions/${input.sessionId}`,
            entityType: "onboarding_task",
            entityId: task.id,
            orgId: ctx.orgId,
            createdBy: ctx.userId,
          });
        }
      }

      return task;
    });

    return result;
  },
  { permission: "onboarding.create", revalidatePath: "/onboarding" },
);
