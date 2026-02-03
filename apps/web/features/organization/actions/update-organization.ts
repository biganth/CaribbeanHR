"use server";

import { createAction } from "@/lib/actions";
import { db, organizations } from "@poultry-pro/db";
import { eq, and, isNull } from "drizzle-orm";
import { updateOrganizationSchema } from "../schemas/organization";

export const updateOrganization = createAction(
  updateOrganizationSchema,
  async (input, ctx) => {
    // Verify org exists
    const [current] = await db
      .select({ id: organizations.id })
      .from(organizations)
      .where(
        and(eq(organizations.id, ctx.orgId), isNull(organizations.deleted_at)),
      )
      .limit(1);

    if (!current) {
      throw new Error("Organization not found");
    }

    const [updated] = await db
      .update(organizations)
      .set({
        ...input,
        updated_by: ctx.userId,
      })
      .where(eq(organizations.id, ctx.orgId))
      .returning();

    return updated;
  },
  { permission: "settings.update", revalidatePath: "/settings" },
);
