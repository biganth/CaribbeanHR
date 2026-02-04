"use server";

import { createAction } from "@/lib/actions";
import {
  db,
  employees,
  departments,
  jobTitles,
  directoryPrivacy,
} from "@poultry-pro/db";
import { eq, and, isNull, sql } from "drizzle-orm";
import { getUpcomingCelebrationsSchema } from "../schemas/dashboard";

export const getUpcomingCelebrations = createAction(
  getUpcomingCelebrationsSchema,
  async (_input, ctx) => {
    const now = new Date();
    const currentMonth = now.getMonth() + 1; // 1-indexed

    // Birthdays this month — match on month of date_of_birth, respect privacy
    const birthdayRows = await db
      .select({
        id: employees.id,
        firstName: employees.firstName,
        lastName: employees.lastName,
        preferredName: employees.preferredName,
        profilePhotoUrl: employees.profilePhotoUrl,
        dateOfBirth: employees.dateOfBirth,
        departmentName: departments.name,
        jobTitle: jobTitles.title,
        showBirthday: directoryPrivacy.showBirthday,
      })
      .from(employees)
      .leftJoin(departments, eq(employees.departmentId, departments.id))
      .leftJoin(jobTitles, eq(employees.jobTitleId, jobTitles.id))
      .leftJoin(
        directoryPrivacy,
        eq(employees.id, directoryPrivacy.employeeId),
      )
      .where(
        and(
          eq(employees.orgId, ctx.orgId),
          isNull(employees.deletedAt),
          eq(employees.employmentStatus, "active"),
          sql`EXTRACT(MONTH FROM ${employees.dateOfBirth}) = ${currentMonth}`,
        ),
      );

    // Filter by privacy — default is to show birthday
    const birthdays = birthdayRows
      .filter((row) => (row.showBirthday ?? true))
      .map((row) => {
        const dob = new Date(row.dateOfBirth + "T00:00:00");
        return {
          id: row.id,
          firstName: row.firstName,
          lastName: row.lastName,
          preferredName: row.preferredName,
          profilePhotoUrl: row.profilePhotoUrl,
          departmentName: row.departmentName,
          jobTitle: row.jobTitle,
          day: dob.getDate(),
          displayDate: dob.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
          }),
        };
      })
      .sort((a, b) => a.day - b.day);

    // Anniversaries this month — match on month of hire_date, respect privacy
    const anniversaryRows = await db
      .select({
        id: employees.id,
        firstName: employees.firstName,
        lastName: employees.lastName,
        preferredName: employees.preferredName,
        profilePhotoUrl: employees.profilePhotoUrl,
        hireDate: employees.hireDate,
        departmentName: departments.name,
        jobTitle: jobTitles.title,
        showWorkAnniversary: directoryPrivacy.showWorkAnniversary,
      })
      .from(employees)
      .leftJoin(departments, eq(employees.departmentId, departments.id))
      .leftJoin(jobTitles, eq(employees.jobTitleId, jobTitles.id))
      .leftJoin(
        directoryPrivacy,
        eq(employees.id, directoryPrivacy.employeeId),
      )
      .where(
        and(
          eq(employees.orgId, ctx.orgId),
          isNull(employees.deletedAt),
          eq(employees.employmentStatus, "active"),
          sql`EXTRACT(MONTH FROM ${employees.hireDate}) = ${currentMonth}`,
          // Only show if at least 1 year — exclude current-year hires
          sql`EXTRACT(YEAR FROM ${employees.hireDate}) < ${now.getFullYear()}`,
        ),
      );

    const anniversaries = anniversaryRows
      .filter((row) => (row.showWorkAnniversary ?? true))
      .map((row) => {
        const hire = new Date(row.hireDate + "T00:00:00");
        const years = now.getFullYear() - hire.getFullYear();
        return {
          id: row.id,
          firstName: row.firstName,
          lastName: row.lastName,
          preferredName: row.preferredName,
          profilePhotoUrl: row.profilePhotoUrl,
          departmentName: row.departmentName,
          jobTitle: row.jobTitle,
          years,
          day: hire.getDate(),
          displayDate: hire.toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
          }),
        };
      })
      .sort((a, b) => a.day - b.day);

    return { birthdays, anniversaries };
  },
  // No permission required — any authenticated user can see celebrations
);
