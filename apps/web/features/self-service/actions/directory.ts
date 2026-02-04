"use server";

import { createAction } from "@/lib/actions";
import {
  db,
  employees,
  departments,
  locations,
  jobTitles,
  directoryPrivacy,
} from "@poultry-pro/db";
import {
  eq,
  and,
  or,
  ilike,
  isNull,
  asc,
  sql,
  aliasedTable,
} from "drizzle-orm";
import { searchDirectorySchema } from "../schemas/directory";

export const searchDirectory = createAction(
  searchDirectorySchema,
  async (input, ctx) => {
    const { limit, offset, search, departmentId, locationId } = input;

    const manager = aliasedTable(employees, "manager");

    // Build WHERE conditions — active employees only
    const conditions = [
      eq(employees.orgId, ctx.orgId),
      isNull(employees.deletedAt),
      eq(employees.employmentStatus, "active"),
    ];

    if (search) {
      conditions.push(
        or(
          ilike(employees.firstName, `%${search}%`),
          ilike(employees.lastName, `%${search}%`),
          ilike(employees.preferredName, `%${search}%`),
          ilike(employees.workEmail, `%${search}%`),
          ilike(jobTitles.title, `%${search}%`),
        )!,
      );
    }

    if (departmentId) {
      conditions.push(eq(employees.departmentId, departmentId));
    }

    if (locationId) {
      conditions.push(eq(employees.locationId, locationId));
    }

    const where = and(...conditions);

    // Fetch directory entries with privacy-filtered fields + count in parallel
    const [data, [countResult]] = await Promise.all([
      db
        .select({
          id: employees.id,
          firstName: employees.firstName,
          lastName: employees.lastName,
          preferredName: employees.preferredName,
          profilePhotoUrl: employees.profilePhotoUrl,
          workEmail: employees.workEmail,
          workPhone: employees.workPhone,
          hireDate: employees.hireDate,
          dateOfBirth: employees.dateOfBirth,
          departmentName: departments.name,
          locationName: locations.name,
          jobTitle: jobTitles.title,
          managerFirstName: manager.firstName,
          managerLastName: manager.lastName,
          // Privacy fields — raw booleans to filter in TypeScript
          mobilePhone: employees.mobilePhone,
          personalEmail: employees.personalEmail,
          personalPhone: employees.personalPhone,
          showPersonalEmail: directoryPrivacy.showPersonalEmail,
          showPersonalPhone: directoryPrivacy.showPersonalPhone,
          showMobilePhone: directoryPrivacy.showMobilePhone,
          showBirthday: directoryPrivacy.showBirthday,
          showWorkAnniversary: directoryPrivacy.showWorkAnniversary,
        })
        .from(employees)
        .leftJoin(departments, eq(employees.departmentId, departments.id))
        .leftJoin(locations, eq(employees.locationId, locations.id))
        .leftJoin(jobTitles, eq(employees.jobTitleId, jobTitles.id))
        .leftJoin(manager, eq(employees.reportsTo, manager.id))
        .leftJoin(
          directoryPrivacy,
          eq(employees.id, directoryPrivacy.employeeId),
        )
        .where(where)
        .orderBy(asc(employees.lastName), asc(employees.firstName))
        .limit(limit)
        .offset(offset),
      db
        .select({ count: sql<number>`count(*)::int` })
        .from(employees)
        .leftJoin(jobTitles, eq(employees.jobTitleId, jobTitles.id))
        .where(where),
    ]);

    // Apply privacy filtering — use defaults if no privacy record exists
    const entries = data.map((row) => {
      const showMobile = row.showMobilePhone ?? true;
      const showBirthday = row.showBirthday ?? true;
      const showAnniversary = row.showWorkAnniversary ?? true;
      const showPersonalEmail = row.showPersonalEmail ?? false;
      const showPersonalPhone = row.showPersonalPhone ?? false;

      // Format birthday as "Mon DD" (no year) if visible
      let birthdayDisplay: string | null = null;
      if (showBirthday && row.dateOfBirth) {
        const date = new Date(row.dateOfBirth + "T00:00:00");
        birthdayDisplay = date.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        });
      }

      // Format work anniversary as "Mon DD" (no year) if visible
      let anniversaryDisplay: string | null = null;
      if (showAnniversary && row.hireDate) {
        const date = new Date(row.hireDate + "T00:00:00");
        anniversaryDisplay = date.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        });
      }

      const managerName =
        row.managerFirstName && row.managerLastName
          ? `${row.managerFirstName} ${row.managerLastName}`
          : null;

      return {
        id: row.id,
        firstName: row.firstName,
        lastName: row.lastName,
        preferredName: row.preferredName,
        profilePhotoUrl: row.profilePhotoUrl,
        workEmail: row.workEmail,
        workPhone: row.workPhone,
        departmentName: row.departmentName,
        locationName: row.locationName,
        jobTitle: row.jobTitle,
        managerName,
        // Privacy-controlled fields
        mobilePhone: showMobile ? row.mobilePhone : null,
        personalEmail: showPersonalEmail ? row.personalEmail : null,
        personalPhone: showPersonalPhone ? row.personalPhone : null,
        birthdayDisplay,
        anniversaryDisplay,
      };
    });

    return {
      data: entries,
      pagination: {
        total: countResult?.count ?? 0,
        limit,
        offset,
        hasMore: offset + limit < (countResult?.count ?? 0),
      },
    };
  },
  // No permission required — any authenticated user can search directory
);
