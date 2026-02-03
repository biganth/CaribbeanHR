"use server";

import { z } from "zod";
import { createAction } from "@/lib/actions";
import { db, organizations } from "@poultry-pro/db";
import { eq, and, isNull } from "drizzle-orm";
import { organizationSettingsSchema } from "@/features/organization/schemas/organization";
import { formatEmployeeNumber } from "../lib/employee-number";

const emptySchema = z.object({});

const DEFAULTS = organizationSettingsSchema.parse({});

export const getNextEmployeeNumber = createAction(
  emptySchema,
  async (_input, ctx) => {
    const [row] = await db
      .select({ settings: organizations.settings })
      .from(organizations)
      .where(
        and(eq(organizations.id, ctx.orgId), isNull(organizations.deleted_at)),
      )
      .limit(1);

    if (!row) {
      throw new Error("Organization not found");
    }

    const stored = (row.settings ?? {}) as Record<string, unknown>;
    const settings = { ...DEFAULTS, ...stored };

    return {
      employeeNumber: formatEmployeeNumber(
        settings.employee_number_prefix,
        settings.employee_number_next_seq,
        settings.employee_number_padding,
      ),
    };
  },
  { permission: "hr_employees.create" },
);
