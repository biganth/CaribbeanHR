"use server";

import { createAction } from "@/lib/actions";
import { db, departments, employees } from "@poultry-pro/db";
import { eq, and, or, ilike, isNull, asc, desc, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { listDepartmentsSchema } from "../schemas/department";

/** Row returned by the enhanced list action */
export interface DepartmentListRow {
  id: string;
  name: string;
  code: string;
  description: string | null;
  parentId: string | null;
  parentName: string | null;
  departmentHeadId: string | null;
  headName: string | null;
  costCenter: string | null;
  isActive: boolean;
  employeeCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export const listDepartments = createAction(
  listDepartmentsSchema,
  async (input, ctx) => {
    const { limit, offset, search, parentId, isActive, sortBy, sortOrder } =
      input;

    // Build WHERE conditions
    const conditions = [
      eq(departments.orgId, ctx.orgId),
      isNull(departments.deletedAt),
    ];

    if (search) {
      conditions.push(
        or(
          ilike(departments.name, `%${search}%`),
          ilike(departments.code, `%${search}%`),
        )!,
      );
    }

    if (parentId) {
      conditions.push(eq(departments.parentId, parentId));
    }

    if (parentId === null) {
      conditions.push(isNull(departments.parentId));
    }

    if (isActive !== null && isActive !== undefined) {
      conditions.push(eq(departments.isActive, isActive));
    }

    const where = and(...conditions);

    // Resolve sort column
    const sortColumn = departments[sortBy] ?? departments.name;
    const orderFn = sortOrder === "desc" ? desc : asc;

    // Aliases for LEFT JOINs
    const parentDept = alias(departments, "parent_dept");
    const headEmp = alias(employees, "head_emp");

    // Fetch data with joins + total count in parallel
    const [data, [countResult]] = await Promise.all([
      db
        .select({
          id: departments.id,
          name: departments.name,
          code: departments.code,
          description: departments.description,
          parentId: departments.parentId,
          parentName: parentDept.name,
          departmentHeadId: departments.departmentHeadId,
          headFirstName: headEmp.firstName,
          headLastName: headEmp.lastName,
          costCenter: departments.costCenter,
          isActive: departments.isActive,
          employeeCount:
            sql<number>`(SELECT count(*)::int FROM hr_employees e WHERE e.department_id = ${departments.id} AND e.org_id = ${ctx.orgId} AND e.deleted_at IS NULL)`,
          createdAt: departments.createdAt,
          updatedAt: departments.updatedAt,
        })
        .from(departments)
        .leftJoin(parentDept, eq(departments.parentId, parentDept.id))
        .leftJoin(headEmp, eq(departments.departmentHeadId, headEmp.id))
        .where(where)
        .orderBy(orderFn(sortColumn))
        .limit(limit)
        .offset(offset),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(departments)
        .where(where),
    ]);

    // Map to DepartmentListRow
    const rows: DepartmentListRow[] = data.map((d) => ({
      id: d.id,
      name: d.name,
      code: d.code,
      description: d.description,
      parentId: d.parentId,
      parentName: d.parentName,
      departmentHeadId: d.departmentHeadId,
      headName:
        d.headFirstName && d.headLastName
          ? `${d.headFirstName} ${d.headLastName}`
          : null,
      costCenter: d.costCenter,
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
  { permission: "hr_departments.read" },
);
