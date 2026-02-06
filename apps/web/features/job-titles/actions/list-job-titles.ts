"use server";

import { createAction } from "@/lib/actions";
import { db, jobTitles, departments, employees } from "@poultry-pro/db";
import { eq, and, or, ilike, isNull, asc, desc, sql } from "drizzle-orm";
import { listJobTitlesSchema } from "../schemas/job-title";

/** Row returned by the list action */
export interface JobTitleListRow {
  id: string;
  title: string;
  description: string | null;
  payGrade: string | null;
  minSalary: string;
  maxSalary: string;
  currency: string;
  departmentId: string | null;
  departmentName: string | null;
  isActive: boolean;
  employeeCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export const listJobTitles = createAction(
  listJobTitlesSchema,
  async (input, ctx) => {
    const { limit, offset, search, isActive, departmentId, sortBy, sortOrder } =
      input;

    // Build WHERE conditions
    const conditions = [
      eq(jobTitles.orgId, ctx.orgId),
      isNull(jobTitles.deletedAt),
    ];

    if (search) {
      conditions.push(
        or(
          ilike(jobTitles.title, `%${search}%`),
          ilike(jobTitles.description, `%${search}%`),
        )!,
      );
    }

    if (isActive !== null && isActive !== undefined) {
      conditions.push(eq(jobTitles.isActive, isActive));
    }

    if (departmentId) {
      conditions.push(eq(jobTitles.departmentId, departmentId));
    }

    const where = and(...conditions);

    // Resolve sort column
    const sortColumn = jobTitles[sortBy] ?? jobTitles.title;
    const orderFn = sortOrder === "desc" ? desc : asc;

    // Fetch data with joins + total count in parallel
    const [data, [countResult]] = await Promise.all([
      db
        .select({
          id: jobTitles.id,
          title: jobTitles.title,
          description: jobTitles.description,
          payGrade: jobTitles.payGrade,
          minSalary: jobTitles.minSalary,
          maxSalary: jobTitles.maxSalary,
          currency: jobTitles.currency,
          departmentId: jobTitles.departmentId,
          departmentName: departments.name,
          isActive: jobTitles.isActive,
          employeeCount:
            sql<number>`(SELECT count(*)::int FROM hr_employees e WHERE e.job_title_id = ${jobTitles.id} AND e.org_id = ${ctx.orgId} AND e.deleted_at IS NULL)`,
          createdAt: jobTitles.createdAt,
          updatedAt: jobTitles.updatedAt,
        })
        .from(jobTitles)
        .leftJoin(departments, eq(jobTitles.departmentId, departments.id))
        .where(where)
        .orderBy(orderFn(sortColumn))
        .limit(limit)
        .offset(offset),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(jobTitles)
        .where(where),
    ]);

    // Map to JobTitleListRow
    const rows: JobTitleListRow[] = data.map((d) => ({
      id: d.id,
      title: d.title,
      description: d.description,
      payGrade: d.payGrade,
      minSalary: d.minSalary,
      maxSalary: d.maxSalary,
      currency: d.currency,
      departmentId: d.departmentId,
      departmentName: d.departmentName,
      isActive: d.isActive,
      employeeCount: d.employeeCount,
      createdAt: d.createdAt,
      updatedAt: d.updatedAt,
    }));

    return {
      data: rows,
      pagination: {
        total: countResult?.count ?? 0,
        limit,
        offset,
        hasMore: offset + limit < (countResult?.count ?? 0),
      },
    };
  },
  { permission: "hr_job_titles.read" },
);
