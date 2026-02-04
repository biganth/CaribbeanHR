"use server";

import { createAction } from "@/lib/actions";
import { db, documentCategories, documents } from "@poultry-pro/db";
import { eq, and, sql, asc, desc } from "drizzle-orm";
import {
  listDocumentCategoriesSchema,
  createDocumentCategorySchema,
  updateDocumentCategorySchema,
  deleteDocumentCategorySchema,
} from "../schemas/document-category";

// ---------------------------------------------------------------------------
// Tree node types
// ---------------------------------------------------------------------------

export interface CategoryTreeNode {
  id: string;
  name: string;
  description: string | null;
  slug: string;
  parentId: string | null;
  visibility: string;
  sortOrder: number;
  icon: string | null;
  isActive: boolean;
  documentCount: number;
  depth: number;
  children: CategoryTreeNode[];
}

interface CategoryCTERow {
  id: string;
  name: string;
  description: string | null;
  slug: string;
  parent_id: string | null;
  visibility: string;
  sort_order: number;
  icon: string | null;
  is_active: boolean;
  document_count: number;
  depth: number;
}

function buildTree(rows: CategoryCTERow[]): CategoryTreeNode[] {
  const nodeMap = new Map<string, CategoryTreeNode>();
  const roots: CategoryTreeNode[] = [];

  for (const row of rows) {
    const node: CategoryTreeNode = {
      id: row.id,
      name: row.name,
      description: row.description,
      slug: row.slug,
      parentId: row.parent_id,
      visibility: row.visibility,
      sortOrder: row.sort_order,
      icon: row.icon,
      isActive: row.is_active,
      documentCount: row.document_count,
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

// ---------------------------------------------------------------------------
// List categories as a tree
// ---------------------------------------------------------------------------

export const listDocumentCategories = createAction(
  listDocumentCategoriesSchema,
  async (input, ctx) => {
    const activeCondition = input.includeInactive
      ? sql`TRUE`
      : sql`c.is_active = true`;

    const rows = await db.execute<CategoryCTERow>(sql`
      WITH RECURSIVE cat_tree AS (
        SELECT
          c.id,
          c.name,
          c.description,
          c.slug,
          c.parent_id,
          c.visibility::text,
          c.sort_order,
          c.icon,
          c.is_active,
          0 AS depth
        FROM hr_document_categories c
        WHERE c.org_id = ${ctx.orgId}
          AND c.parent_id IS NULL
          AND ${activeCondition}

        UNION ALL

        SELECT
          ch.id,
          ch.name,
          ch.description,
          ch.slug,
          ch.parent_id,
          ch.visibility::text,
          ch.sort_order,
          ch.icon,
          ch.is_active,
          ct.depth + 1
        FROM hr_document_categories ch
        INNER JOIN cat_tree ct ON ch.parent_id = ct.id
        WHERE ch.org_id = ${ctx.orgId}
          AND ${activeCondition}
      )
      SELECT
        ct.*,
        (
          SELECT count(*)::int
          FROM hr_documents d
          WHERE d.category_id = ct.id
            AND d.org_id = ${ctx.orgId}
            AND d.is_latest_version = true
        ) AS document_count
      FROM cat_tree ct
      ORDER BY ct.depth, ct.sort_order, ct.name
    `);

    return buildTree(rows as CategoryCTERow[]);
  },
  { permission: "hr_employees.read" },
);

// ---------------------------------------------------------------------------
// List categories flat (for select dropdowns)
// ---------------------------------------------------------------------------

export const listDocumentCategoriesFlat = createAction(
  listDocumentCategoriesSchema,
  async (input, ctx) => {
    const conditions = [eq(documentCategories.orgId, ctx.orgId)];

    if (!input.includeInactive) {
      conditions.push(eq(documentCategories.isActive, true));
    }

    const categories = await db
      .select({
        id: documentCategories.id,
        name: documentCategories.name,
        slug: documentCategories.slug,
        parentId: documentCategories.parentId,
        visibility: documentCategories.visibility,
        sortOrder: documentCategories.sortOrder,
        isActive: documentCategories.isActive,
      })
      .from(documentCategories)
      .where(and(...conditions))
      .orderBy(asc(documentCategories.sortOrder), asc(documentCategories.name));

    return categories;
  },
  { permission: "hr_employees.read" },
);

// ---------------------------------------------------------------------------
// Create category
// ---------------------------------------------------------------------------

export const createDocumentCategory = createAction(
  createDocumentCategorySchema,
  async (input, ctx) => {
    // Check for duplicate slug within the org
    const [existing] = await db
      .select({ id: documentCategories.id })
      .from(documentCategories)
      .where(
        and(
          eq(documentCategories.orgId, ctx.orgId),
          eq(documentCategories.slug, input.slug),
        ),
      )
      .limit(1);

    if (existing) {
      throw new Error(
        "A category with this slug already exists in your organization",
      );
    }

    // Validate parentId exists if provided
    if (input.parentId) {
      const [parent] = await db
        .select({ id: documentCategories.id })
        .from(documentCategories)
        .where(
          and(
            eq(documentCategories.id, input.parentId),
            eq(documentCategories.orgId, ctx.orgId),
          ),
        )
        .limit(1);

      if (!parent) {
        throw new Error("Parent category not found");
      }
    }

    const [category] = await db
      .insert(documentCategories)
      .values({
        name: input.name,
        description: input.description,
        slug: input.slug,
        parentId: input.parentId ?? null,
        visibility: input.visibility,
        sortOrder: input.sortOrder,
        icon: input.icon ?? null,
        orgId: ctx.orgId,
        createdBy: ctx.userId,
      })
      .returning();

    return category;
  },
  { permission: "hr_employees.create" },
);

// ---------------------------------------------------------------------------
// Update category
// ---------------------------------------------------------------------------

export const updateDocumentCategory = createAction(
  updateDocumentCategorySchema,
  async (input, ctx) => {
    const { id, ...updates } = input;

    const [existing] = await db
      .select({ id: documentCategories.id })
      .from(documentCategories)
      .where(
        and(
          eq(documentCategories.id, id),
          eq(documentCategories.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!existing) {
      throw new Error("Category not found");
    }

    // Check slug uniqueness if updating slug
    if (updates.slug) {
      const [duplicate] = await db
        .select({ id: documentCategories.id })
        .from(documentCategories)
        .where(
          and(
            eq(documentCategories.orgId, ctx.orgId),
            eq(documentCategories.slug, updates.slug),
          ),
        )
        .limit(1);

      if (duplicate && duplicate.id !== id) {
        throw new Error("A category with this slug already exists");
      }
    }

    // Prevent setting parentId to self or descendant
    if (updates.parentId === id) {
      throw new Error("A category cannot be its own parent");
    }

    const setValues: Record<string, unknown> = {};
    if (updates.name !== undefined) setValues.name = updates.name;
    if (updates.description !== undefined)
      setValues.description = updates.description;
    if (updates.slug !== undefined) setValues.slug = updates.slug;
    if (updates.parentId !== undefined)
      setValues.parentId = updates.parentId ?? null;
    if (updates.visibility !== undefined)
      setValues.visibility = updates.visibility;
    if (updates.sortOrder !== undefined) setValues.sortOrder = updates.sortOrder;
    if (updates.icon !== undefined) setValues.icon = updates.icon;
    if (updates.isActive !== undefined) setValues.isActive = updates.isActive;

    const [updated] = await db
      .update(documentCategories)
      .set(setValues)
      .where(
        and(
          eq(documentCategories.id, id),
          eq(documentCategories.orgId, ctx.orgId),
        ),
      )
      .returning();

    return updated;
  },
  { permission: "hr_employees.create" },
);

// ---------------------------------------------------------------------------
// Delete category (only if no documents use it)
// ---------------------------------------------------------------------------

export const deleteDocumentCategory = createAction(
  deleteDocumentCategorySchema,
  async (input, ctx) => {
    const [existing] = await db
      .select({ id: documentCategories.id })
      .from(documentCategories)
      .where(
        and(
          eq(documentCategories.id, input.id),
          eq(documentCategories.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!existing) {
      throw new Error("Category not found");
    }

    // Check for documents using this category
    const [docCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(documents)
      .where(
        and(
          eq(documents.categoryId, input.id),
          eq(documents.orgId, ctx.orgId),
        ),
      );

    if (Number(docCount?.count ?? 0) > 0) {
      throw new Error(
        "Cannot delete a category that has documents. Move or remove the documents first.",
      );
    }

    // Check for child categories
    const [childCount] = await db
      .select({ count: sql<number>`count(*)` })
      .from(documentCategories)
      .where(
        and(
          eq(documentCategories.parentId, input.id),
          eq(documentCategories.orgId, ctx.orgId),
        ),
      );

    if (Number(childCount?.count ?? 0) > 0) {
      throw new Error(
        "Cannot delete a category that has subcategories. Remove subcategories first.",
      );
    }

    await db
      .delete(documentCategories)
      .where(
        and(
          eq(documentCategories.id, input.id),
          eq(documentCategories.orgId, ctx.orgId),
        ),
      );

    return { deleted: true };
  },
  { permission: "hr_employees.create" },
);
