"use server";

import { z } from "zod";
import { createAction } from "@/lib/actions";
import { db, organizations } from "@poultry-pro/db";
import { eq, and, isNull } from "drizzle-orm";

const emptySchema = z.object({});

export const getOrganization = createAction(
  emptySchema,
  async (_input, ctx) => {
    const [org] = await db
      .select()
      .from(organizations)
      .where(
        and(eq(organizations.id, ctx.orgId), isNull(organizations.deleted_at)),
      )
      .limit(1);

    if (!org) {
      throw new Error("Organization not found");
    }

    return org;
  },
  { permission: "settings.read" },
);
