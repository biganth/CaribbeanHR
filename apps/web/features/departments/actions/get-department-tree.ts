"use server";

import { createAction } from "@/lib/actions";
import { db } from "@poultry-pro/db";
import { sql } from "drizzle-orm";
import { getDepartmentTreeSchema } from "../schemas/department";

/** A department node in the tree with nested children */
export interface DepartmentTreeNode {
  id: string;
  name: string;
  code: string;
  description: string | null;
  parentId: string | null;
  departmentHeadId: string | null;
  headName: string | null;
  costCenter: string | null;
  isActive: boolean;
  employeeCount: number;
  depth: number;
  children: DepartmentTreeNode[];
}

/** Raw row returned by the recursive CTE */
interface DepartmentCTERow {
  id: string;
  name: string;
  code: string;
  description: string | null;
  parent_id: string | null;
  department_head_id: string | null;
  head_name: string | null;
  cost_center: string | null;
  is_active: boolean;
  employee_count: number;
  depth: number;
}

/**
 * Build a tree from a flat array of CTE rows.
 * Rows are expected to be ordered by depth (breadth-first).
 */
function buildTree(rows: DepartmentCTERow[]): DepartmentTreeNode[] {
  const nodeMap = new Map<string, DepartmentTreeNode>();
  const roots: DepartmentTreeNode[] = [];

  for (const row of rows) {
    const node: DepartmentTreeNode = {
      id: row.id,
      name: row.name,
      code: row.code,
      description: row.description,
      parentId: row.parent_id,
      departmentHeadId: row.department_head_id,
      headName: row.head_name,
      costCenter: row.cost_center,
      isActive: row.is_active,
      employeeCount: row.employee_count,
      depth: row.depth,
      children: [],
    };

    nodeMap.set(node.id, node);

    if (row.parent_id && nodeMap.has(row.parent_id)) {
      nodeMap.get(row.parent_id)!.children.push(node);
    } else {
      roots.push(node);
    }
  }

  return roots;
}

export const getDepartmentTree = createAction(
  getDepartmentTreeSchema,
  async (input, ctx) => {
    const rootCondition = input.rootId
      ? sql`d.id = ${input.rootId}`
      : sql`d.parent_id IS NULL`;

    const rows = await db.execute<DepartmentCTERow>(sql`
      WITH RECURSIVE dept_tree AS (
        SELECT
          d.id,
          d.name,
          d.code,
          d.description,
          d.parent_id,
          d.department_head_id,
          d.cost_center,
          d.is_active,
          0 AS depth
        FROM hr_departments d
        WHERE d.org_id = ${ctx.orgId}
          AND d.deleted_at IS NULL
          AND ${rootCondition}

        UNION ALL

        SELECT
          c.id,
          c.name,
          c.code,
          c.description,
          c.parent_id,
          c.department_head_id,
          c.cost_center,
          c.is_active,
          dt.depth + 1
        FROM hr_departments c
        INNER JOIN dept_tree dt ON c.parent_id = dt.id
        WHERE c.org_id = ${ctx.orgId}
          AND c.deleted_at IS NULL
      )
      SELECT
        dt.*,
        CASE WHEN e.id IS NOT NULL THEN e.first_name || ' ' || e.last_name ELSE NULL END AS head_name,
        (SELECT count(*)::int FROM hr_employees emp WHERE emp.department_id = dt.id AND emp.org_id = ${ctx.orgId} AND emp.deleted_at IS NULL) AS employee_count
      FROM dept_tree dt
      LEFT JOIN hr_employees e ON dt.department_head_id = e.id
      ORDER BY dt.depth, dt.name
    `);

    return buildTree(rows as DepartmentCTERow[]);
  },
  { permission: "hr_departments.read" },
);
