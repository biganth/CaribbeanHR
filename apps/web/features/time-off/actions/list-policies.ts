"use server";

import { createAction } from "@/lib/actions";
import { db, timeOffPolicies } from "@poultry-pro/db";
import { eq, and, or, ilike, isNull, asc, desc, sql } from "drizzle-orm";
import type { InferSelectModel } from "drizzle-orm";
import { listPoliciesSchema } from "../schemas/time-off";

export type PolicyListRow = InferSelectModel<typeof timeOffPolicies>;

export const listPolicies = createAction(
  listPoliciesSchema,
  async (input, ctx) => {
    const { limit, offset, search, policyType, isActive, sortBy, sortOrder } =
      input;

    // Build WHERE conditions
    const conditions = [
      eq(timeOffPolicies.orgId, ctx.orgId),
      isNull(timeOffPolicies.deletedAt),
    ];

    if (search) {
      conditions.push(
        or(
          ilike(timeOffPolicies.name, `%${search}%`),
          ilike(timeOffPolicies.code, `%${search}%`),
        )!,
      );
    }

    if (policyType) {
      conditions.push(eq(timeOffPolicies.policyType, policyType));
    }

    if (isActive !== null && isActive !== undefined) {
      conditions.push(eq(timeOffPolicies.isActive, isActive));
    }

    const where = and(...conditions);

    // Resolve sort column
    const sortColumn =
      sortBy === "displayOrder"
        ? timeOffPolicies.displayOrder
        : (timeOffPolicies[sortBy] ?? timeOffPolicies.displayOrder);
    const orderFn = sortOrder === "desc" ? desc : asc;

    // Fetch data + total count in parallel
    const [data, [countResult]] = await Promise.all([
      db
        .select()
        .from(timeOffPolicies)
        .where(where)
        .orderBy(orderFn(sortColumn))
        .limit(limit)
        .offset(offset),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(timeOffPolicies)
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
  { permission: "time_off.read" },
);
