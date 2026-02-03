"use server";

import { createAction } from "@/lib/actions";
import { db, employees } from "@poultry-pro/db";
import { eq, and } from "drizzle-orm";
import { createEmployeeSchema } from "../schemas/employee";

export const createEmployee = createAction(
  createEmployeeSchema,
  async (input, ctx) => {
    // Check for duplicate work email within the org
    const [existing] = await db
      .select({ id: employees.id })
      .from(employees)
      .where(
        and(
          eq(employees.orgId, ctx.orgId),
          eq(employees.workEmail, input.workEmail),
        ),
      )
      .limit(1);

    if (existing) {
      throw new Error("An employee with this work email already exists");
    }

    // Check for duplicate employee number within the org
    const [existingNumber] = await db
      .select({ id: employees.id })
      .from(employees)
      .where(
        and(
          eq(employees.orgId, ctx.orgId),
          eq(employees.employeeNumber, input.employeeNumber),
        ),
      )
      .limit(1);

    if (existingNumber) {
      throw new Error("An employee with this employee number already exists");
    }

    const [employee] = await db
      .insert(employees)
      .values({
        ...input,
        orgId: ctx.orgId,
        createdBy: ctx.userId,
        updatedBy: ctx.userId,
      })
      .returning();

    return employee;
  },
  { permission: "hr_employees.create" },
);
