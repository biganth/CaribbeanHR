"use server";

import { createAction } from "@/lib/actions";
import {
  db,
  onboardingTasks,
  onboardingSessions,
  employees,
  profiles,
} from "@poultry-pro/db";
import { eq, and, asc, sql } from "drizzle-orm";
import { listMyTasksSchema } from "../schemas/onboarding";

export const listMyTasks = createAction(
  listMyTasksSchema,
  async (input, ctx) => {
    const { limit, offset, status } = input;

    // Get the employee ID for the current user
    const [profile] = await db
      .select({ employeeId: profiles.employee_id })
      .from(profiles)
      .where(eq(profiles.id, ctx.userId))
      .limit(1);

    if (!profile?.employeeId) {
      return { data: [], pagination: { total: 0, limit, offset, hasMore: false } };
    }

    const conditions = [
      eq(onboardingTasks.assignedToId, profile.employeeId),
      eq(onboardingTasks.orgId, ctx.orgId),
    ];

    if (status) {
      conditions.push(eq(onboardingTasks.status, status));
    }

    const where = and(...conditions);

    const [data, [countResult]] = await Promise.all([
      db
        .select({
          id: onboardingTasks.id,
          sessionId: onboardingTasks.sessionId,
          title: onboardingTasks.title,
          description: onboardingTasks.description,
          phase: onboardingTasks.phase,
          category: onboardingTasks.category,
          status: onboardingTasks.status,
          dueDate: onboardingTasks.dueDate,
          isMandatory: onboardingTasks.isMandatory,
          requiresDocumentUpload: onboardingTasks.requiresDocumentUpload,
          notes: onboardingTasks.notes,
          createdAt: onboardingTasks.createdAt,
          employeeFirstName: employees.firstName,
          employeeLastName: employees.lastName,
          sessionStatus: onboardingSessions.status,
        })
        .from(onboardingTasks)
        .innerJoin(
          onboardingSessions,
          eq(onboardingTasks.sessionId, onboardingSessions.id),
        )
        .innerJoin(
          employees,
          eq(onboardingSessions.employeeId, employees.id),
        )
        .where(where)
        .orderBy(asc(onboardingTasks.dueDate), asc(onboardingTasks.sortOrder))
        .limit(limit)
        .offset(offset),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(onboardingTasks)
        .where(where),
    ]);

    const total = countResult?.count ?? 0;

    return {
      data,
      pagination: { total, limit, offset, hasMore: offset + limit < total },
    };
  },
  { permission: "onboarding.read" },
);
