"use server";

import { createAction } from "@/lib/actions/wrappers";
import {
  db,
  employees,
  departments,
  divisions,
  locations,
  timeOffRequests,
  timeOffPolicies,
  onboardingSessions,
  onboardingTemplates,
  documents,
  signatureRequests,
  employmentHistory,
} from "@poultry-pro/db";
import {
  eq,
  and,
  isNull,
  sql,
  gte,
  lte,
  desc,
  ne,
} from "drizzle-orm";
import { z } from "zod";

// ---------- Headcount Report ----------

const headcountFiltersSchema = z.object({
  departmentId: z.string().uuid().optional(),
  locationId: z.string().uuid().optional(),
  divisionId: z.string().uuid().optional(),
  employmentStatus: z.string().optional(),
  employmentType: z.string().optional(),
});

export const getHeadcountReport = createAction(
  headcountFiltersSchema,
  async (input, ctx) => {
    const conditions = [
      eq(employees.orgId, ctx.orgId),
      isNull(employees.deletedAt),
    ];

    if (input.departmentId) conditions.push(eq(employees.departmentId, input.departmentId));
    if (input.locationId) conditions.push(eq(employees.locationId, input.locationId));
    if (input.divisionId) conditions.push(eq(employees.divisionId, input.divisionId));
    if (input.employmentStatus) conditions.push(eq(employees.employmentStatus, input.employmentStatus));
    if (input.employmentType) conditions.push(eq(employees.employmentType, input.employmentType));

    const where = and(...conditions);

    // Summary stats
    const [totalResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(employees)
      .where(where);

    // By department
    const byDepartment = await db
      .select({
        departmentName: departments.name,
        count: sql<number>`count(*)::int`,
      })
      .from(employees)
      .innerJoin(departments, eq(employees.departmentId, departments.id))
      .where(where)
      .groupBy(departments.name)
      .orderBy(desc(sql`count(*)`));

    // By status
    const byStatus = await db
      .select({
        status: employees.employmentStatus,
        count: sql<number>`count(*)::int`,
      })
      .from(employees)
      .where(where)
      .groupBy(employees.employmentStatus);

    // By employment type
    const byType = await db
      .select({
        type: employees.employmentType,
        count: sql<number>`count(*)::int`,
      })
      .from(employees)
      .where(where)
      .groupBy(employees.employmentType);

    // By location
    const byLocation = await db
      .select({
        locationName: locations.name,
        count: sql<number>`count(*)::int`,
      })
      .from(employees)
      .innerJoin(locations, eq(employees.locationId, locations.id))
      .where(where)
      .groupBy(locations.name)
      .orderBy(desc(sql`count(*)`));

    return {
      total: totalResult?.count ?? 0,
      byDepartment,
      byStatus,
      byType,
      byLocation,
    };
  },
  { permission: "hr_employees.read" },
);

// ---------- Time Off Report ----------

const timeOffFiltersSchema = z.object({
  year: z.number().optional(),
  departmentId: z.string().uuid().optional(),
});

export const getTimeOffReport = createAction(
  timeOffFiltersSchema,
  async (input, ctx) => {
    const year = input.year ?? new Date().getFullYear();
    const startDate = `${year}-01-01`;
    const endDate = `${year}-12-31`;

    const conditions = [
      gte(timeOffRequests.startDate, startDate),
      lte(timeOffRequests.startDate, endDate),
      eq(timeOffRequests.status, "approved"),
    ];

    // By policy type
    const byPolicy = await db
      .select({
        policyName: timeOffPolicies.name,
        requestCount: sql<number>`count(*)::int`,
        totalDays: sql<number>`coalesce(sum(${timeOffRequests.totalDays}::numeric), 0)::numeric`,
      })
      .from(timeOffRequests)
      .innerJoin(timeOffPolicies, eq(timeOffRequests.policyId, timeOffPolicies.id))
      .where(and(...conditions))
      .groupBy(timeOffPolicies.name)
      .orderBy(desc(sql`count(*)`));

    // By department
    const byDepartment = await db
      .select({
        departmentName: departments.name,
        requestCount: sql<number>`count(*)::int`,
        totalDays: sql<number>`coalesce(sum(${timeOffRequests.totalDays}::numeric), 0)::numeric`,
      })
      .from(timeOffRequests)
      .innerJoin(employees, eq(timeOffRequests.employeeId, employees.id))
      .innerJoin(departments, eq(employees.departmentId, departments.id))
      .where(and(...conditions))
      .groupBy(departments.name)
      .orderBy(desc(sql`count(*)`));

    // Monthly trend
    const monthlyTrend = await db
      .select({
        month: sql<string>`to_char(${timeOffRequests.startDate}::date, 'YYYY-MM')`,
        requestCount: sql<number>`count(*)::int`,
        totalDays: sql<number>`coalesce(sum(${timeOffRequests.totalDays}::numeric), 0)::numeric`,
      })
      .from(timeOffRequests)
      .where(and(...conditions))
      .groupBy(sql`to_char(${timeOffRequests.startDate}::date, 'YYYY-MM')`)
      .orderBy(sql`to_char(${timeOffRequests.startDate}::date, 'YYYY-MM')`);

    // Pending requests count
    const [pendingResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(timeOffRequests)
      .where(eq(timeOffRequests.status, "pending"));

    return {
      year,
      byPolicy,
      byDepartment,
      monthlyTrend,
      pendingCount: pendingResult?.count ?? 0,
    };
  },
  { permission: "hr_employees.read" },
);

// ---------- Onboarding Report ----------

export const getOnboardingReport = createAction(
  z.object({}),
  async (_input, ctx) => {
    // Session status breakdown
    const byStatus = await db
      .select({
        status: onboardingSessions.status,
        count: sql<number>`count(*)::int`,
      })
      .from(onboardingSessions)
      .groupBy(onboardingSessions.status);

    // By template
    const byTemplate = await db
      .select({
        templateName: onboardingTemplates.name,
        sessionCount: sql<number>`count(*)::int`,
        completedCount: sql<number>`count(*) filter (where ${onboardingSessions.status} = 'completed')::int`,
      })
      .from(onboardingSessions)
      .innerJoin(onboardingTemplates, eq(onboardingSessions.templateId, onboardingTemplates.id))
      .groupBy(onboardingTemplates.name)
      .orderBy(desc(sql`count(*)`));

    // Average completion (for completed sessions with both start and completed dates)
    const [avgResult] = await db
      .select({
        avgDays: sql<number>`coalesce(avg(${onboardingSessions.completedDate}::date - ${onboardingSessions.startDate}::date), 0)::int`,
      })
      .from(onboardingSessions)
      .where(eq(onboardingSessions.status, "completed"));

    return {
      byStatus,
      byTemplate,
      avgCompletionDays: avgResult?.avgDays ?? 0,
    };
  },
  { permission: "hr_employees.read" },
);

// ---------- Turnover Report ----------

const turnoverFiltersSchema = z.object({
  year: z.number().optional(),
});

export const getTurnoverReport = createAction(
  turnoverFiltersSchema,
  async (input, ctx) => {
    const year = input.year ?? new Date().getFullYear();
    const startDate = `${year}-01-01`;
    const endDate = `${year}-12-31`;

    // Terminations this year
    const terminations = await db
      .select({
        month: sql<string>`to_char(${employmentHistory.effectiveDate}::date, 'YYYY-MM')`,
        count: sql<number>`count(*)::int`,
      })
      .from(employmentHistory)
      .innerJoin(employees, eq(employmentHistory.employeeId, employees.id))
      .where(
        and(
          eq(employees.orgId, ctx.orgId),
          eq(employmentHistory.changeType, "termination"),
          gte(employmentHistory.effectiveDate, startDate),
          lte(employmentHistory.effectiveDate, endDate),
        ),
      )
      .groupBy(sql`to_char(${employmentHistory.effectiveDate}::date, 'YYYY-MM')`)
      .orderBy(sql`to_char(${employmentHistory.effectiveDate}::date, 'YYYY-MM')`);

    // New hires this year
    const hires = await db
      .select({
        month: sql<string>`to_char(${employmentHistory.effectiveDate}::date, 'YYYY-MM')`,
        count: sql<number>`count(*)::int`,
      })
      .from(employmentHistory)
      .innerJoin(employees, eq(employmentHistory.employeeId, employees.id))
      .where(
        and(
          eq(employees.orgId, ctx.orgId),
          eq(employmentHistory.changeType, "hire"),
          gte(employmentHistory.effectiveDate, startDate),
          lte(employmentHistory.effectiveDate, endDate),
        ),
      )
      .groupBy(sql`to_char(${employmentHistory.effectiveDate}::date, 'YYYY-MM')`)
      .orderBy(sql`to_char(${employmentHistory.effectiveDate}::date, 'YYYY-MM')`);

    // Total counts for the year
    const [terminationTotal] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(employmentHistory)
      .innerJoin(employees, eq(employmentHistory.employeeId, employees.id))
      .where(
        and(
          eq(employees.orgId, ctx.orgId),
          eq(employmentHistory.changeType, "termination"),
          gte(employmentHistory.effectiveDate, startDate),
          lte(employmentHistory.effectiveDate, endDate),
        ),
      );

    const [hireTotal] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(employmentHistory)
      .innerJoin(employees, eq(employmentHistory.employeeId, employees.id))
      .where(
        and(
          eq(employees.orgId, ctx.orgId),
          eq(employmentHistory.changeType, "hire"),
          gte(employmentHistory.effectiveDate, startDate),
          lte(employmentHistory.effectiveDate, endDate),
        ),
      );

    // Average headcount for turnover rate calculation
    const [avgHeadcount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(employees)
      .where(and(eq(employees.orgId, ctx.orgId), isNull(employees.deletedAt)));

    const terminationCount = terminationTotal?.count ?? 0;
    const headcount = avgHeadcount?.count ?? 1;
    const turnoverRate =
      headcount > 0
        ? Math.round((terminationCount / headcount) * 100 * 10) / 10
        : 0;

    return {
      year,
      terminations,
      hires,
      terminationCount,
      hireCount: hireTotal?.count ?? 0,
      currentHeadcount: headcount,
      turnoverRate,
    };
  },
  { permission: "hr_employees.read" },
);

// ---------- Document Compliance Report ----------

export const getDocumentComplianceReport = createAction(
  z.object({}),
  async (_input, ctx) => {
    const now = new Date();
    const thirtyDaysFromNow = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    // Expiring within 30 days
    const [expiringResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(documents)
      .where(
        and(
          eq(documents.orgId, ctx.orgId),
          eq(documents.status, "active"),
          eq(documents.isLatestVersion, true),
          gte(documents.expiresAt, now),
          lte(documents.expiresAt, thirtyDaysFromNow),
        ),
      );

    // Already expired
    const [expiredResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(documents)
      .where(
        and(
          eq(documents.orgId, ctx.orgId),
          eq(documents.status, "expired"),
          eq(documents.isLatestVersion, true),
        ),
      );

    // Pending signature requests
    const [pendingSignatures] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(signatureRequests)
      .where(
        and(
          eq(signatureRequests.orgId, ctx.orgId),
          eq(signatureRequests.status, "pending"),
        ),
      );

    // Total active documents
    const [totalDocs] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(documents)
      .where(
        and(
          eq(documents.orgId, ctx.orgId),
          eq(documents.isLatestVersion, true),
          ne(documents.status, "archived"),
        ),
      );

    // Documents by status
    const byStatus = await db
      .select({
        status: documents.status,
        count: sql<number>`count(*)::int`,
      })
      .from(documents)
      .where(
        and(
          eq(documents.orgId, ctx.orgId),
          eq(documents.isLatestVersion, true),
        ),
      )
      .groupBy(documents.status);

    return {
      expiringCount: expiringResult?.count ?? 0,
      expiredCount: expiredResult?.count ?? 0,
      pendingSignatures: pendingSignatures?.count ?? 0,
      totalDocuments: totalDocs?.count ?? 0,
      byStatus,
    };
  },
  { permission: "hr_employees.read" },
);

// ---------- Filter options (departments, locations, divisions) ----------

export const getFilterOptions = createAction(
  z.object({}),
  async (_input, ctx) => {
    const [deptList, locList, divList] = await Promise.all([
      db
        .select({ id: departments.id, name: departments.name })
        .from(departments)
        .where(and(eq(departments.orgId, ctx.orgId), eq(departments.isActive, true)))
        .orderBy(departments.name),
      db
        .select({ id: locations.id, name: locations.name })
        .from(locations)
        .where(and(eq(locations.orgId, ctx.orgId), eq(locations.isActive, true)))
        .orderBy(locations.name),
      db
        .select({ id: divisions.id, name: divisions.name })
        .from(divisions)
        .where(and(eq(divisions.orgId, ctx.orgId), eq(divisions.isActive, true)))
        .orderBy(divisions.name),
    ]);

    return { departments: deptList, locations: locList, divisions: divList };
  },
  { permission: "hr_employees.read" },
);
