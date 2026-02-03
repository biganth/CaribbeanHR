"use server";

import { createAction } from "@/lib/actions";
import {
  db,
  onboardingSessions,
  onboardingTemplates,
  employees,
} from "@poultry-pro/db";
import { eq, and, ilike, sql, asc, desc } from "drizzle-orm";
import { listSessionsSchema } from "../schemas/onboarding";
import type { InferSelectModel } from "drizzle-orm";

export type SessionListRow = InferSelectModel<typeof onboardingSessions> & {
  employeeFirstName: string;
  employeeLastName: string;
  templateName: string;
  hrContactName: string | null;
  buddyName: string | null;
};

export const listSessions = createAction(
  listSessionsSchema,
  async (input, ctx) => {
    const { limit, offset, search, status, employeeId, sortBy, sortOrder } =
      input;

    const conditions = [eq(onboardingSessions.orgId, ctx.orgId)];

    if (status) {
      conditions.push(eq(onboardingSessions.status, status));
    }

    if (employeeId) {
      conditions.push(eq(onboardingSessions.employeeId, employeeId));
    }

    const where = and(...conditions);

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

    const sortCol = {
      startDate: onboardingSessions.startDate,
      status: onboardingSessions.status,
      progressPercentage: onboardingSessions.progressPercentage,
      createdAt: onboardingSessions.createdAt,
    }[sortBy];

    const orderFn = sortOrder === "desc" ? desc : asc;

    // Build base query without search first
    let baseWhere = where;

    const [data, [countResult]] = await Promise.all([
      db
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
          createdBy: onboardingSessions.createdBy,
          updatedBy: onboardingSessions.updatedBy,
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
          search
            ? and(
                baseWhere,
                sql`(${ilike(employees.firstName, `%${search}%`)} OR ${ilike(employees.lastName, `%${search}%`)})`,
              )
            : baseWhere,
        )
        .orderBy(orderFn(sortCol))
        .limit(limit)
        .offset(offset),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(onboardingSessions)
        .where(baseWhere),
    ]);

    const total = countResult?.count ?? 0;

    return {
      data: data as SessionListRow[],
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total,
      },
    };
  },
  { permission: "onboarding.read" },
);
