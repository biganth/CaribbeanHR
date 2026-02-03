"use server";

import { createAction } from "@/lib/actions";
import {
  db,
  onboardingSessions,
  onboardingTasks,
  onboardingTaskTemplates,
  onboardingTemplates,
  employees,
  notifications,
} from "@poultry-pro/db";
import { eq, and, isNull, asc } from "drizzle-orm";
import { createSessionSchema } from "../schemas/onboarding";

export const createSession = createAction(
  createSessionSchema,
  async (input, ctx) => {
    // Verify template exists and is active
    const [template] = await db
      .select()
      .from(onboardingTemplates)
      .where(
        and(
          eq(onboardingTemplates.id, input.templateId),
          eq(onboardingTemplates.orgId, ctx.orgId),
          isNull(onboardingTemplates.deletedAt),
          eq(onboardingTemplates.isActive, true),
        ),
      )
      .limit(1);

    if (!template) {
      throw new Error("Template not found or inactive");
    }

    // Verify employee exists
    const [employee] = await db
      .select({
        id: employees.id,
        firstName: employees.firstName,
        lastName: employees.lastName,
        reportsTo: employees.reportsTo,
      })
      .from(employees)
      .where(
        and(
          eq(employees.id, input.employeeId),
          eq(employees.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!employee) {
      throw new Error("Employee not found");
    }

    // Fetch task templates for this template
    const taskTemplatesList = await db
      .select()
      .from(onboardingTaskTemplates)
      .where(eq(onboardingTaskTemplates.templateId, input.templateId))
      .orderBy(
        asc(onboardingTaskTemplates.phase),
        asc(onboardingTaskTemplates.sortOrder),
      );

    // Create session + tasks in a transaction
    const result = await db.transaction(async (tx) => {
      // Create the session
      const [session] = await tx
        .insert(onboardingSessions)
        .values({
          employeeId: input.employeeId,
          templateId: input.templateId,
          startDate: input.startDate,
          expectedEndDate: input.expectedEndDate || null,
          status: "in_progress",
          totalTasks: taskTemplatesList.length,
          completedTasks: 0,
          hrContactId: input.hrContactId || null,
          buddyId: input.buddyId || null,
          notes: input.notes || null,
          orgId: ctx.orgId,
          createdBy: ctx.userId,
          updatedBy: ctx.userId,
        })
        .returning();

      // Create task instances from templates
      const startDateObj = new Date(input.startDate);
      const tasksToInsert = taskTemplatesList.map((tt) => {
        // Resolve assignment type to actual person
        let assignedToId: string | null = null;
        if (tt.assignmentType === "specific_user") {
          assignedToId = tt.assignedToUserId;
        } else if (tt.assignmentType === "manager") {
          assignedToId = employee.reportsTo;
        } else if (tt.assignmentType === "hr_contact") {
          assignedToId = input.hrContactId || null;
        } else if (tt.assignmentType === "buddy") {
          assignedToId = input.buddyId || null;
        } else if (tt.assignmentType === "employee") {
          assignedToId = input.employeeId;
        }

        // Calculate due date
        let dueDate: string | null = null;
        if (tt.dueDaysAfterStart) {
          const due = new Date(startDateObj);
          due.setDate(due.getDate() + tt.dueDaysAfterStart);
          dueDate = due.toISOString().split("T")[0];
        }

        return {
          sessionId: session.id,
          taskTemplateId: tt.id,
          title: tt.title,
          description: tt.description,
          phase: tt.phase,
          category: tt.category,
          assignmentType: tt.assignmentType,
          assignedToId,
          sortOrder: tt.sortOrder,
          dueDate,
          isMandatory: tt.isMandatory,
          requiresDocumentUpload: tt.requiresDocumentUpload,
          orgId: ctx.orgId,
        };
      });

      let tasks: Array<{ id: string; assignedToId: string | null; title: string }> = [];
      if (tasksToInsert.length > 0) {
        tasks = await tx
          .insert(onboardingTasks)
          .values(tasksToInsert)
          .returning({
            id: onboardingTasks.id,
            assignedToId: onboardingTasks.assignedToId,
            title: onboardingTasks.title,
          });
      }

      // Create notifications for assigned people
      const notificationsToInsert = tasks
        .filter((t) => t.assignedToId)
        .map((t) => ({
          recipientId: t.assignedToId!,
          type: "onboarding_task_assigned" as const,
          title: "New onboarding task assigned",
          message: `You have been assigned the task "${t.title}" for onboarding ${employee.firstName} ${employee.lastName}.`,
          actionUrl: `/onboarding/sessions/${session.id}`,
          entityType: "onboarding_task",
          entityId: t.id,
          orgId: ctx.orgId,
          createdBy: ctx.userId,
        }));

      if (notificationsToInsert.length > 0) {
        await tx.insert(notifications).values(notificationsToInsert);
      }

      // Session started notification for the employee
      await tx.insert(notifications).values({
        recipientId: input.employeeId,
        type: "onboarding_session_started" as const,
        title: "Welcome! Your onboarding has started",
        message: `Your onboarding process using the "${template.name}" template has begun. Check your tasks to get started.`,
        actionUrl: `/onboarding/sessions/${session.id}`,
        entityType: "onboarding_session",
        entityId: session.id,
        orgId: ctx.orgId,
        createdBy: ctx.userId,
      });

      return session;
    });

    return result;
  },
  { permission: "onboarding.create", revalidatePath: "/onboarding" },
);
