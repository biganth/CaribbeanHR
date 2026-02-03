"use server";

import { createAction } from "@/lib/actions";
import {
  db,
  onboardingTemplates,
  onboardingTaskTemplates,
  departments,
} from "@poultry-pro/db";
import { eq, and, isNull, ilike, sql, asc, desc } from "drizzle-orm";
import { listTemplatesSchema } from "../schemas/onboarding";
import type { InferSelectModel } from "drizzle-orm";

export type TemplateListRow = InferSelectModel<typeof onboardingTemplates> & {
  departmentName: string | null;
  taskCount: number;
};

export const listTemplates = createAction(
  listTemplatesSchema,
  async (input, ctx) => {
    const { limit, offset, search, departmentId, isActive, sortBy, sortOrder } =
      input;

    const conditions = [
      eq(onboardingTemplates.orgId, ctx.orgId),
      isNull(onboardingTemplates.deletedAt),
    ];

    if (search) {
      conditions.push(
        sql`(${ilike(onboardingTemplates.name, `%${search}%`)} OR ${ilike(onboardingTemplates.code, `%${search}%`)})`,
      );
    }

    if (departmentId) {
      conditions.push(eq(onboardingTemplates.departmentId, departmentId));
    }

    if (isActive !== undefined) {
      conditions.push(eq(onboardingTemplates.isActive, isActive));
    }

    const where = and(...conditions);

    const sortCol = {
      name: onboardingTemplates.name,
      code: onboardingTemplates.code,
      createdAt: onboardingTemplates.createdAt,
      updatedAt: onboardingTemplates.updatedAt,
    }[sortBy];

    const orderFn = sortOrder === "desc" ? desc : asc;

    // Subquery for task count
    const taskCountSq = db
      .select({
        templateId: onboardingTaskTemplates.templateId,
        count: sql<number>`count(*)::int`.as("task_count"),
      })
      .from(onboardingTaskTemplates)
      .groupBy(onboardingTaskTemplates.templateId)
      .as("task_count_sq");

    const [data, [countResult]] = await Promise.all([
      db
        .select({
          id: onboardingTemplates.id,
          name: onboardingTemplates.name,
          code: onboardingTemplates.code,
          description: onboardingTemplates.description,
          departmentId: onboardingTemplates.departmentId,
          employmentType: onboardingTemplates.employmentType,
          estimatedDurationDays: onboardingTemplates.estimatedDurationDays,
          isDefault: onboardingTemplates.isDefault,
          isActive: onboardingTemplates.isActive,
          orgId: onboardingTemplates.orgId,
          createdAt: onboardingTemplates.createdAt,
          updatedAt: onboardingTemplates.updatedAt,
          deletedAt: onboardingTemplates.deletedAt,
          createdBy: onboardingTemplates.createdBy,
          updatedBy: onboardingTemplates.updatedBy,
          departmentName: departments.name,
          taskCount: sql<number>`COALESCE(${taskCountSq.count}, 0)`.as(
            "task_count",
          ),
        })
        .from(onboardingTemplates)
        .leftJoin(
          departments,
          eq(onboardingTemplates.departmentId, departments.id),
        )
        .leftJoin(
          taskCountSq,
          eq(onboardingTemplates.id, taskCountSq.templateId),
        )
        .where(where)
        .orderBy(orderFn(sortCol))
        .limit(limit)
        .offset(offset),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(onboardingTemplates)
        .where(where),
    ]);

    const total = countResult?.count ?? 0;

    return {
      data: data as TemplateListRow[],
      pagination: {
        total,
        limit,
        offset,
        hasMore: offset + limit < total,
      },
    };
  },
  { permission: "onboarding.read" },
);
