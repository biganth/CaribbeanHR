"use server";

import { createAction } from "@/lib/actions";
import { db, divisions, employees } from "@poultry-pro/db";
import { eq, and, or, ilike, isNull, asc, desc, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { listDivisionsSchema } from "../schemas/division";

/** Row returned by the list action */
export interface DivisionListRow {
  id: string;
  name: string;
  code: string | null;
  description: string | null;
  divisionHeadId: string | null;
  headName: string | null;
  isActive: boolean;
  employeeCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export const listDivisions = createAction(
  listDivisionsSchema,
  async (input, ctx) => {
    const { limit, offset, search, isActive, sortBy, sortOrder } = input;

    // Build WHERE conditions
    const conditions = [
      eq(divisions.orgId, ctx.orgId),
      isNull(divisions.deletedAt),
    ];

    if (search) {
      conditions.push(
        or(
          ilike(divisions.name, `%${search}%`),
          ilike(divisions.code, `%${search}%`),
        )!,
      );
    }

    if (isActive !== null && isActive !== undefined) {
      conditions.push(eq(divisions.isActive, isActive));
    }

    const where = and(...conditions);

    // Resolve sort column
    const sortColumn = divisions[sortBy] ?? divisions.name;
    const orderFn = sortOrder === "desc" ? desc : asc;

    // Alias for LEFT JOIN
    const headEmp = alias(employees, "head_emp");

    // Fetch data with joins + total count in parallel
    const [data, [countResult]] = await Promise.all([
      db
        .select({
          id: divisions.id,
          name: divisions.name,
          code: divisions.code,
          description: divisions.description,
          divisionHeadId: divisions.divisionHeadId,
          headFirstName: headEmp.firstName,
          headLastName: headEmp.lastName,
          isActive: divisions.isActive,
          employeeCount:
            sql<number>`(SELECT count(*)::int FROM hr_employees e WHERE e.division_id = ${divisions.id} AND e.org_id = ${ctx.orgId} AND e.deleted_at IS NULL)`,
          createdAt: divisions.createdAt,
          updatedAt: divisions.updatedAt,
        })
        .from(divisions)
        .leftJoin(headEmp, eq(divisions.divisionHeadId, headEmp.id))
        .where(where)
        .orderBy(orderFn(sortColumn))
        .limit(limit)
        .offset(offset),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(divisions)
        .where(where),
    ]);

    // Map to DivisionListRow
    const rows: DivisionListRow[] = data.map((d) => ({
      id: d.id,
      name: d.name,
      code: d.code,
      description: d.description,
      divisionHeadId: d.divisionHeadId,
      headName:
        d.headFirstName && d.headLastName
          ? `${d.headFirstName} ${d.headLastName}`
          : null,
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
  { permission: "hr_divisions.read" },
);
