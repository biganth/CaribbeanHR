"use server";

import { createAction } from "@/lib/actions";
import { db, departments } from "@poultry-pro/db";
import { eq, and, or, ilike, isNull, asc, desc, sql } from "drizzle-orm";
import { listDepartmentsSchema } from "../schemas/department";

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

    // Fetch data + total count in parallel
    const [data, [countResult]] = await Promise.all([
      db
        .select()
        .from(departments)
        .where(where)
        .orderBy(orderFn(sortColumn))
        .limit(limit)
        .offset(offset),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(departments)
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
  { permission: "hr_departments.read" },
);
