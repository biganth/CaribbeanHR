"use server";

import { createAction } from "@/lib/actions";
import { db, jobTitles, employees } from "@poultry-pro/db";
import { eq, and, isNull, sql } from "drizzle-orm";
import { deleteJobTitleSchema } from "../schemas/job-title";

export const deleteJobTitle = createAction(
  deleteJobTitleSchema,
  async (input, ctx) => {
    // Verify job title exists
    const [existing] = await db
      .select({ id: jobTitles.id })
      .from(jobTitles)
      .where(
        and(
          eq(jobTitles.id, input.id),
          eq(jobTitles.orgId, ctx.orgId),
          isNull(jobTitles.deletedAt),
        ),
      )
      .limit(1);

    if (!existing) {
      throw new Error("Job title not found");
    }

    // Check for active employees
    const [empCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(employees)
      .where(
        and(
          eq(employees.jobTitleId, input.id),
          eq(employees.orgId, ctx.orgId),
          isNull(employees.deletedAt),
        ),
      );

    if (empCount && empCount.count > 0) {
      throw new Error(
        "Cannot delete job title with active employees. Reassign employees first.",
      );
    }

    // Soft delete
    const [deleted] = await db
      .update(jobTitles)
      .set({ deletedAt: new Date() })
      .where(and(eq(jobTitles.id, input.id), eq(jobTitles.orgId, ctx.orgId)))
      .returning({ id: jobTitles.id, deletedAt: jobTitles.deletedAt });

    return deleted;
  },
  { permission: "hr_job_titles.delete" },
);
