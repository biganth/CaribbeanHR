"use server";

import { createAction } from "@/lib/actions";
import { db, jobTitles } from "@poultry-pro/db";
import { eq, and, isNull, ilike } from "drizzle-orm";
import { createJobTitleSchema } from "../schemas/job-title";

export const createJobTitle = createAction(
  createJobTitleSchema,
  async (input, ctx) => {
    // Check for duplicate title within the org
    const [existing] = await db
      .select({ id: jobTitles.id })
      .from(jobTitles)
      .where(
        and(
          eq(jobTitles.orgId, ctx.orgId),
          ilike(jobTitles.title, input.title),
          isNull(jobTitles.deletedAt),
        ),
      )
      .limit(1);

    if (existing) {
      throw new Error(
        "A job title with this name already exists in your organization",
      );
    }

    const [jobTitle] = await db
      .insert(jobTitles)
      .values({
        ...input,
        orgId: ctx.orgId,
      })
      .returning();

    return jobTitle;
  },
  { permission: "hr_job_titles.create" },
);
