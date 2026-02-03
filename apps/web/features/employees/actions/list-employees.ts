"use server";

import { withAuth } from "@poultry-pro/auth";
import { db, employees } from "@poultry-pro/db";
import { eq, and, or, ilike, isNull, asc, desc, sql } from "drizzle-orm";
import {
  listEmployeesSchema,
  type ListEmployeesInput,
} from "../schemas/employee";

export const listEmployees = withAuth(
  async (input: ListEmployeesInput, ctx) => {
    const parsed = listEmployeesSchema.safeParse(input);
    if (!parsed.success) {
      const fieldErrors = parsed.error.flatten().fieldErrors;
      const err = new Error("Validation failed");
      (err as Error & { fieldErrors: Record<string, string[]> }).fieldErrors =
        fieldErrors as Record<string, string[]>;
      throw err;
    }

    const {
      limit,
      offset,
      search,
      departmentId,
      employmentStatus,
      employmentType,
      sortBy,
      sortOrder,
    } = parsed.data;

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

    // Fetch data + total count in parallel
    const [data, [countResult]] = await Promise.all([
      db
        .select()
        .from(employees)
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
