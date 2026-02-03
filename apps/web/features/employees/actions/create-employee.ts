"use server";

import { withAuth } from "@poultry-pro/auth";
import { db, employees } from "@poultry-pro/db";
import { eq, and } from "drizzle-orm";
import {
  createEmployeeSchema,
  type CreateEmployeeInput,
} from "../schemas/employee";

export const createEmployee = withAuth(
  async (input: CreateEmployeeInput, ctx) => {
    const parsed = createEmployeeSchema.safeParse(input);
    if (!parsed.success) {
      // Throw with a structured message the wrapper will catch
      const fieldErrors = parsed.error.flatten().fieldErrors;
      const err = new Error("Validation failed");
      (err as Error & { fieldErrors: Record<string, string[]> }).fieldErrors =
        fieldErrors as Record<string, string[]>;
      throw err;
    }

    const data = parsed.data;

    // Check for duplicate work email within the org
    const [existing] = await db
      .select({ id: employees.id })
      .from(employees)
      .where(
        and(
          eq(employees.orgId, ctx.orgId),
          eq(employees.workEmail, data.workEmail),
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
          eq(employees.employeeNumber, data.employeeNumber),
        ),
      )
      .limit(1);

    if (existingNumber) {
      throw new Error("An employee with this employee number already exists");
    }

    const [employee] = await db
      .insert(employees)
      .values({
        ...data,
        orgId: ctx.orgId,
        createdBy: ctx.userId,
        updatedBy: ctx.userId,
      })
      .returning();

    return employee;
  },
  { permission: "hr_employees.create" },
);
