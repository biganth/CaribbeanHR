"use server";

import {
  db,
  departments,
  divisions,
  locations,
  jobTitles,
  employees,
} from "@poultry-pro/db";
import { eq, and, isNull, asc } from "drizzle-orm";
import { withAuth } from "@poultry-pro/auth";
import type { ReferenceData } from "../types";

const EMPTY_REFERENCE_DATA: ReferenceData = {
  departments: [],
  divisions: [],
  locations: [],
  jobTitles: [],
  employees: [],
};

/** Fetch reference data for employee form dropdowns (departments, divisions, etc.) */
export async function fetchReferenceData(): Promise<ReferenceData> {
  const fetcher = withAuth(async (_input: void, ctx) => {
    const [deptResult, divResult, locResult, jtResult, empResult] =
      await Promise.all([
        db
          .select({ id: departments.id, name: departments.name })
          .from(departments)
          .where(
            and(
              eq(departments.orgId, ctx.orgId),
              isNull(departments.deletedAt),
            ),
          )
          .orderBy(asc(departments.name)),
        db
          .select({ id: divisions.id, name: divisions.name })
          .from(divisions)
          .where(
            and(eq(divisions.orgId, ctx.orgId), isNull(divisions.deletedAt)),
          )
          .orderBy(asc(divisions.name)),
        db
          .select({ id: locations.id, name: locations.name })
          .from(locations)
          .where(
            and(eq(locations.orgId, ctx.orgId), isNull(locations.deletedAt)),
          )
          .orderBy(asc(locations.name)),
        db
          .select({ id: jobTitles.id, title: jobTitles.title })
          .from(jobTitles)
          .where(
            and(
              eq(jobTitles.orgId, ctx.orgId),
              isNull(jobTitles.deletedAt),
            ),
          )
          .orderBy(asc(jobTitles.title)),
        db
          .select({
            id: employees.id,
            firstName: employees.firstName,
            lastName: employees.lastName,
          })
          .from(employees)
          .where(
            and(
              eq(employees.orgId, ctx.orgId),
              isNull(employees.deletedAt),
              eq(employees.employmentStatus, "active"),
            ),
          )
          .orderBy(asc(employees.lastName), asc(employees.firstName)),
      ]);

    return {
      departments: deptResult,
      divisions: divResult,
      locations: locResult,
      jobTitles: jtResult.map((jt) => ({ id: jt.id, name: jt.title })),
      employees: empResult.map((e) => ({
        id: e.id,
        name: `${e.firstName} ${e.lastName}`,
      })),
    };
  });

  const result = await fetcher(undefined as void);
  if (!result.success || !result.data) {
    return EMPTY_REFERENCE_DATA;
  }
  return result.data;
}
