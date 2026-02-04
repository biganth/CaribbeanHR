"use server";

import { createAction } from "@/lib/actions/wrappers";
import { db, auditLog } from "@poultry-pro/db";
import { eq, and, sql, gte, lte, desc, ilike } from "drizzle-orm";
import { z } from "zod";

const listAuditLogsSchema = z.object({
  limit: z.number().min(1).max(100).default(50),
  offset: z.number().min(0).default(0),
  tableName: z.string().optional(),
  action: z.enum(["INSERT", "UPDATE", "DELETE"]).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  search: z.string().optional(),
});

export const listAuditLogs = createAction(
  listAuditLogsSchema,
  async (input, ctx) => {
    const conditions = [eq(auditLog.orgId, ctx.orgId)];

    if (input.tableName) {
      conditions.push(eq(auditLog.tableName, input.tableName));
    }
    if (input.action) {
      conditions.push(eq(auditLog.action, input.action));
    }
    if (input.startDate) {
      conditions.push(gte(auditLog.createdAt, new Date(input.startDate)));
    }
    if (input.endDate) {
      conditions.push(lte(auditLog.createdAt, new Date(input.endDate)));
    }
    if (input.search) {
      conditions.push(ilike(auditLog.tableName, `%${input.search}%`));
    }

    const where = and(...conditions);

    const [data, [countResult]] = await Promise.all([
      db
        .select()
        .from(auditLog)
        .where(where)
        .orderBy(desc(auditLog.createdAt))
        .limit(input.limit)
        .offset(input.offset),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(auditLog)
        .where(where),
    ]);

    // Get distinct table names for filter dropdown
    const tableNames = await db
      .selectDistinct({ tableName: auditLog.tableName })
      .from(auditLog)
      .where(eq(auditLog.orgId, ctx.orgId))
      .orderBy(auditLog.tableName);

    return {
      data,
      pagination: {
        total: countResult?.count ?? 0,
        limit: input.limit,
        offset: input.offset,
        hasMore: input.offset + input.limit < (countResult?.count ?? 0),
      },
      tableNames: tableNames.map((t) => t.tableName),
    };
  },
  { permission: "system.admin" },
);
