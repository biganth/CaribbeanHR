"use server";

import { createAction } from "@/lib/actions";
import { db, employees, departments, jobTitles } from "@poultry-pro/db";
import { eq, and, or, ilike, isNull, asc, desc, sql } from "drizzle-orm";
import { listEmployeesSchema } from "../schemas/employee";

export const listEmployees = createAction(
  listEmployeesSchema,
  async (input, ctx) => {
    const {
      limit,
      offset,
      search,
      departmentId,
      employmentStatus,
      employmentType,
      sortBy,
      sortOrder,
    } = input;

    // Build WHERE conditions
    const conditions = [
      eq(employees.orgId, ctx.orgId),
      isNull(employees.deletedAt),
    ];

    if (search) {
      conditions.push(
        or(
          ilike(employees.firstName, `%${search}%`),
          ilike(employees.lastName, `%${search}%`),
          ilike(employees.workEmail, `%${search}%`),
          ilike(employees.employeeNumber, `%${search}%`),
        )!,
      );
    }

    if (departmentId) {
      conditions.push(eq(employees.departmentId, departmentId));
    }

    if (employmentStatus) {
      conditions.push(eq(employees.employmentStatus, employmentStatus));
    }

    if (employmentType) {
      conditions.push(eq(employees.employmentType, employmentType));
    }

    const where = and(...conditions);

    // Resolve sort column
    const sortColumn = employees[sortBy] ?? employees.lastName;
    const orderFn = sortOrder === "desc" ? desc : asc;

    // Fetch data with joined department/job title names + total count in parallel
    const [data, [countResult]] = await Promise.all([
      db
        .select({
          id: employees.id,
          firstName: employees.firstName,
          lastName: employees.lastName,
          preferredName: employees.preferredName,
          workEmail: employees.workEmail,
          employeeNumber: employees.employeeNumber,
          hireDate: employees.hireDate,
          employmentStatus: employees.employmentStatus,
          employmentType: employees.employmentType,
          profilePhotoUrl: employees.profilePhotoUrl,
          departmentId: employees.departmentId,
          jobTitleId: employees.jobTitleId,
          departmentName: departments.name,
          jobTitleName: jobTitles.title,
        })
        .from(employees)
        .leftJoin(departments, eq(employees.departmentId, departments.id))
        .leftJoin(jobTitles, eq(employees.jobTitleId, jobTitles.id))
        .where(where)
        .orderBy(orderFn(sortColumn))
        .limit(limit)
        .offset(offset),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(employees)
        .where(where),
    ]);

    return {
      data,
      pagination: {
        total: countResult?.count ?? 0,
        limit,
        offset,
        hasMore: offset + limit < (countResult?.count ?? 0),
      },
    };
  },
  { permission: "hr_employees.read" },
);
