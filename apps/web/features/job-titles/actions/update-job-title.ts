"use server";

import { createAction } from "@/lib/actions";
import { db, jobTitles } from "@poultry-pro/db";
import { eq, and, isNull, ne, ilike } from "drizzle-orm";
import { updateJobTitleSchema } from "../schemas/job-title";

export const updateJobTitle = createAction(
  updateJobTitleSchema,
  async (input, ctx) => {
    const { id, ...updates } = input;

    // Verify job title exists
    const [current] = await db
      .select()
      .from(jobTitles)
      .where(
        and(
          eq(jobTitles.id, id),
          eq(jobTitles.orgId, ctx.orgId),
          isNull(jobTitles.deletedAt),
        ),
      )
      .limit(1);

    if (!current) {
      throw new Error("Job title not found");
    }

    // Check for duplicate title if it's being changed
    if (updates.title && updates.title !== current.title) {
      const [dup] = await db
        .select({ id: jobTitles.id })
        .from(jobTitles)
        .where(
          and(
            eq(jobTitles.orgId, ctx.orgId),
            ilike(jobTitles.title, updates.title),
            isNull(jobTitles.deletedAt),
            ne(jobTitles.id, id),
          ),
        )
        .limit(1);

      if (dup) {
        throw new Error(
          "A job title with this name already exists in your organization",
        );
      }
    }

    const [updated] = await db
      .update(jobTitles)
      .set(updates)
      .where(and(eq(jobTitles.id, id), eq(jobTitles.orgId, ctx.orgId)))
      .returning();

    return updated;
  },
  { permission: "hr_job_titles.update" },
);
