"use server";

import { createAction } from "@/lib/actions";
import {
  db,
  onboardingSessions,
  onboardingTasks,
  onboardingTaskDocuments,
  onboardingChecklistItems,
  onboardingTemplates,
  employees,
} from "@poultry-pro/db";
import { eq, and, asc, sql } from "drizzle-orm";
import { getSessionSchema } from "../schemas/onboarding";

export const getSession = createAction(
  getSessionSchema,
  async (input, ctx) => {
    // Aliases for employee joins
    const hrContact = db
      .select({
        id: employees.id,
        fullName:
          sql<string>`${employees.firstName} || ' ' || ${employees.lastName}`.as(
            "hr_contact_name",
          ),
      })
      .from(employees)
      .as("hr_contact");

    const buddy = db
      .select({
        id: employees.id,
        fullName:
          sql<string>`${employees.firstName} || ' ' || ${employees.lastName}`.as(
            "buddy_name",
          ),
      })
      .from(employees)
      .as("buddy");

    const [session] = await db
      .select({
        id: onboardingSessions.id,
        employeeId: onboardingSessions.employeeId,
        templateId: onboardingSessions.templateId,
        startDate: onboardingSessions.startDate,
        expectedEndDate: onboardingSessions.expectedEndDate,
        completedDate: onboardingSessions.completedDate,
        status: onboardingSessions.status,
        totalTasks: onboardingSessions.totalTasks,
        completedTasks: onboardingSessions.completedTasks,
        progressPercentage: onboardingSessions.progressPercentage,
        hrContactId: onboardingSessions.hrContactId,
        buddyId: onboardingSessions.buddyId,
        notes: onboardingSessions.notes,
        orgId: onboardingSessions.orgId,
        createdAt: onboardingSessions.createdAt,
        updatedAt: onboardingSessions.updatedAt,
        employeeFirstName: employees.firstName,
        employeeLastName: employees.lastName,
        templateName: onboardingTemplates.name,
        hrContactName: hrContact.fullName,
        buddyName: buddy.fullName,
      })
      .from(onboardingSessions)
      .innerJoin(employees, eq(onboardingSessions.employeeId, employees.id))
      .innerJoin(
        onboardingTemplates,
        eq(onboardingSessions.templateId, onboardingTemplates.id),
      )
      .leftJoin(hrContact, eq(onboardingSessions.hrContactId, hrContact.id))
      .leftJoin(buddy, eq(onboardingSessions.buddyId, buddy.id))
      .where(
        and(
          eq(onboardingSessions.id, input.id),
          eq(onboardingSessions.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!session) {
      throw new Error("Session not found");
    }

    // Aliases for task assignees
    const taskAssignee = db
      .select({
        id: employees.id,
        fullName:
          sql<string>`${employees.firstName} || ' ' || ${employees.lastName}`.as(
            "assignee_name",
          ),
      })
      .from(employees)
      .as("task_assignee");

    // Fetch tasks with assignee names
    const tasks = await db
      .select({
        id: onboardingTasks.id,
        sessionId: onboardingTasks.sessionId,
        taskTemplateId: onboardingTasks.taskTemplateId,
        title: onboardingTasks.title,
        description: onboardingTasks.description,
        phase: onboardingTasks.phase,
        category: onboardingTasks.category,
        assignmentType: onboardingTasks.assignmentType,
        assignedToId: onboardingTasks.assignedToId,
        status: onboardingTasks.status,
        completedAt: onboardingTasks.completedAt,
        completedBy: onboardingTasks.completedBy,
        skippedReason: onboardingTasks.skippedReason,
        sortOrder: onboardingTasks.sortOrder,
        dueDate: onboardingTasks.dueDate,
        isMandatory: onboardingTasks.isMandatory,
        requiresDocumentUpload: onboardingTasks.requiresDocumentUpload,
        notes: onboardingTasks.notes,
        orgId: onboardingTasks.orgId,
        createdAt: onboardingTasks.createdAt,
        updatedAt: onboardingTasks.updatedAt,
        assigneeName: taskAssignee.fullName,
      })
      .from(onboardingTasks)
      .leftJoin(taskAssignee, eq(onboardingTasks.assignedToId, taskAssignee.id))
      .where(eq(onboardingTasks.sessionId, input.id))
      .orderBy(asc(onboardingTasks.sortOrder));

    // Fetch documents for all tasks
    const documents = await db
      .select()
      .from(onboardingTaskDocuments)
      .where(eq(onboardingTaskDocuments.sessionId, input.id));

    // Fetch checklist items
    const checklistItems = await db
      .select()
      .from(onboardingChecklistItems)
      .where(eq(onboardingChecklistItems.sessionId, input.id))
      .orderBy(asc(onboardingChecklistItems.sortOrder));

    return {
      ...session,
      tasks,
      documents,
      checklistItems,
    };
  },
  { permission: "onboarding.read" },
);
