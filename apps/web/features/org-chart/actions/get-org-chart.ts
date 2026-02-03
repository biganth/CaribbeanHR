"use server";

import { createAction } from "@/lib/actions";
import { db } from "@poultry-pro/db";
import { sql } from "drizzle-orm";
import { getOrgChartSchema } from "../schemas/org-chart";
import type { OrgChartNode } from "../types";

/** Raw row returned by the recursive CTE */
interface OrgChartCTERow {
  id: string;
  first_name: string;
  last_name: string;
  preferred_name: string | null;
  employee_number: string;
  profile_photo_url: string | null;
  employment_status: string;
  job_title: string | null;
  department_name: string | null;
  division_name: string | null;
  location_name: string | null;
  reports_to: string | null;
  direct_report_count: number;
  depth: number;
}

/**
 * Build a tree from a flat array of CTE rows ordered by depth.
 */
function buildTree(rows: OrgChartCTERow[]): OrgChartNode[] {
  const nodeMap = new Map<string, OrgChartNode>();
  const roots: OrgChartNode[] = [];

  for (const row of rows) {
    const node: OrgChartNode = {
      id: row.id,
      firstName: row.first_name,
      lastName: row.last_name,
      preferredName: row.preferred_name,
      employeeNumber: row.employee_number,
      profilePhotoUrl: row.profile_photo_url,
      employmentStatus:
        row.employment_status as OrgChartNode["employmentStatus"],
      jobTitle: row.job_title,
      departmentName: row.department_name,
      divisionName: row.division_name,
      locationName: row.location_name,
      reportsTo: row.reports_to,
      directReportCount: row.direct_report_count,
      depth: row.depth,
      children: [],
    };

    nodeMap.set(node.id, node);

    if (row.reports_to && nodeMap.has(row.reports_to)) {
      nodeMap.get(row.reports_to)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  return roots;
}

export const getOrgChart = createAction(
  getOrgChartSchema,
  async (input, ctx) => {
    const rootCondition = input.rootId
      ? sql`e.id = ${input.rootId}`
      : sql`e.reports_to IS NULL`;

    const rows = await db.execute<OrgChartCTERow>(sql`
      WITH RECURSIVE org_tree AS (
        -- Anchor: root employees (no manager, or specific root)
        SELECT
          e.id,
          e.first_name,
          e.last_name,
          e.preferred_name,
          e.employee_number,
          e.profile_photo_url,
          e.employment_status,
          e.reports_to,
          e.job_title_id,
          e.department_id,
          e.division_id,
          e.location_id,
          0 AS depth
        FROM hr_employees e
        WHERE e.org_id = ${ctx.orgId}
          AND e.deleted_at IS NULL
          AND ${rootCondition}

        UNION ALL

        -- Recursive: direct reports
        SELECT
          c.id,
          c.first_name,
          c.last_name,
          c.preferred_name,
          c.employee_number,
          c.profile_photo_url,
          c.employment_status,
          c.reports_to,
          c.job_title_id,
          c.department_id,
          c.division_id,
          c.location_id,
          ot.depth + 1
        FROM hr_employees c
        INNER JOIN org_tree ot ON c.reports_to = ot.id
        WHERE c.org_id = ${ctx.orgId}
          AND c.deleted_at IS NULL
          AND ot.depth < 10
      )
      SELECT
        ot.id,
        ot.first_name,
        ot.last_name,
        ot.preferred_name,
        ot.employee_number,
        ot.profile_photo_url,
        ot.employment_status,
        ot.reports_to,
        ot.depth,
        jt.title AS job_title,
        d.name AS department_name,
        div.name AS division_name,
        loc.name AS location_name,
        (
          SELECT count(*)::int
          FROM hr_employees sub
          WHERE sub.reports_to = ot.id
            AND sub.org_id = ${ctx.orgId}
            AND sub.deleted_at IS NULL
        ) AS direct_report_count
      FROM org_tree ot
      LEFT JOIN hr_job_titles jt ON ot.job_title_id = jt.id
      LEFT JOIN hr_departments d ON ot.department_id = d.id
      LEFT JOIN hr_divisions div ON ot.division_id = div.id
      LEFT JOIN hr_locations loc ON ot.location_id = loc.id
      ORDER BY ot.depth, ot.last_name, ot.first_name
    `);

    return buildTree(rows as OrgChartCTERow[]);
  },
  { permission: "hr_employees.read" },
);
