"use server";

import { createAction } from "@/lib/actions/wrappers";
import {
  db,
  employees,
  departments,
  timeOffRequests,
  onboardingSessions,
  documents,
  employmentHistory,
} from "@poultry-pro/db";
import {
  eq,
  and,
  isNull,
  sql,
  gte,
  lte,
  count,
  desc,
} from "drizzle-orm";
import { z } from "zod";

const emptySchema = z.object({});

/**
 * Get headline KPI metrics for the HR dashboard.
 */
export const getDashboardMetrics = createAction(
  emptySchema,
  async (_input, ctx) => {
    const now = new Date();
    const thirtyDaysAgo = new Date(now);
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const thirtyDaysAgoStr = thirtyDaysAgo.toISOString().split("T")[0];

    const [
      [totalEmployees],
      [activeEmployees],
      [totalDepartments],
      [pendingTimeOff],
      [activeOnboarding],
      [newHiresThisMonth],
      [expiringDocuments],
    ] = await Promise.all([
      // Total employees (not deleted)
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(employees)
        .where(
          and(eq(employees.orgId, ctx.orgId), isNull(employees.deletedAt)),
        ),
      // Active employees
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(employees)
        .where(
          and(
            eq(employees.orgId, ctx.orgId),
            isNull(employees.deletedAt),
            eq(employees.employmentStatus, "active"),
          ),
        ),
      // Total active departments
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(departments)
        .where(
          and(
            eq(departments.orgId, ctx.orgId),
            eq(departments.isActive, true),
          ),
        ),
      // Pending time-off requests
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(timeOffRequests)
        .where(eq(timeOffRequests.status, "pending")),
      // Active onboarding sessions
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(onboardingSessions)
        .where(eq(onboardingSessions.status, "in_progress")),
      // New hires in last 30 days
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(employees)
        .where(
          and(
            eq(employees.orgId, ctx.orgId),
            isNull(employees.deletedAt),
            gte(employees.hireDate, thirtyDaysAgoStr),
          ),
        ),
      // Documents expiring in next 30 days
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(documents)
        .where(
          and(
            eq(documents.orgId, ctx.orgId),
            eq(documents.status, "active"),
            eq(documents.isLatestVersion, true),
            gte(documents.expiresAt, now),
            lte(
              documents.expiresAt,
              new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000),
            ),
          ),
        ),
    ]);

    return {
      totalEmployees: totalEmployees?.count ?? 0,
      activeEmployees: activeEmployees?.count ?? 0,
      totalDepartments: totalDepartments?.count ?? 0,
      pendingTimeOff: pendingTimeOff?.count ?? 0,
      activeOnboarding: activeOnboarding?.count ?? 0,
      newHiresThisMonth: newHiresThisMonth?.count ?? 0,
      expiringDocuments: expiringDocuments?.count ?? 0,
    };
  },
  { permission: "hr_employees.read" },
);

/**
 * Get employee count per department for bar chart.
 */
export const getDepartmentBreakdown = createAction(
  emptySchema,
  async (_input, ctx) => {
    const result = await db
      .select({
        departmentName: departments.name,
        employeeCount: sql<number>`count(${employees.id})::int`,
      })
      .from(departments)
      .leftJoin(
        employees,
        and(
          eq(employees.departmentId, departments.id),
          isNull(employees.deletedAt),
        ),
      )
      .where(
        and(
          eq(departments.orgId, ctx.orgId),
          eq(departments.isActive, true),
        ),
      )
      .groupBy(departments.name)
      .orderBy(desc(sql`count(${employees.id})`));

    return result;
  },
  { permission: "hr_employees.read" },
);

/**
 * Get employee status distribution for pie chart.
 */
export const getStatusDistribution = createAction(
  emptySchema,
  async (_input, ctx) => {
    const result = await db
      .select({
        status: employees.employmentStatus,
        count: sql<number>`count(*)::int`,
      })
      .from(employees)
      .where(and(eq(employees.orgId, ctx.orgId), isNull(employees.deletedAt)))
      .groupBy(employees.employmentStatus);

    return result;
  },
  { permission: "hr_employees.read" },
);

/**
 * Get employment type distribution for pie chart.
 */
export const getEmploymentTypeDistribution = createAction(
  emptySchema,
  async (_input, ctx) => {
    const result = await db
      .select({
        type: employees.employmentType,
        count: sql<number>`count(*)::int`,
      })
      .from(employees)
      .where(and(eq(employees.orgId, ctx.orgId), isNull(employees.deletedAt)))
      .groupBy(employees.employmentType);

    return result;
  },
  { permission: "hr_employees.read" },
);

/**
 * Get recent employment history events (last 10).
 */
export const getRecentActivity = createAction(
  emptySchema,
  async (_input, ctx) => {
    const result = await db
      .select({
        id: employmentHistory.id,
        changeType: employmentHistory.changeType,
        effectiveDate: employmentHistory.effectiveDate,
        reason: employmentHistory.reason,
        firstName: employees.firstName,
        lastName: employees.lastName,
        employeeNumber: employees.employeeNumber,
      })
      .from(employmentHistory)
      .innerJoin(employees, eq(employmentHistory.employeeId, employees.id))
      .where(eq(employees.orgId, ctx.orgId))
      .orderBy(desc(employmentHistory.createdAt))
      .limit(10);

    return result;
  },
  { permission: "hr_employees.read" },
);

/**
 * Get monthly hiring trend for the past 12 months.
 */
export const getHiringTrend = createAction(
  emptySchema,
  async (_input, ctx) => {
    const twelveMonthsAgo = new Date();
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 11);
    twelveMonthsAgo.setDate(1);
    const startDate = twelveMonthsAgo.toISOString().split("T")[0];

    const result = await db
      .select({
        month: sql<string>`to_char(${employees.hireDate}::date, 'YYYY-MM')`,
        count: sql<number>`count(*)::int`,
      })
      .from(employees)
      .where(
        and(
          eq(employees.orgId, ctx.orgId),
          isNull(employees.deletedAt),
          gte(employees.hireDate, startDate),
        ),
      )
      .groupBy(sql`to_char(${employees.hireDate}::date, 'YYYY-MM')`)
      .orderBy(sql`to_char(${employees.hireDate}::date, 'YYYY-MM')`);

    return result;
  },
  { permission: "hr_employees.read" },
);
