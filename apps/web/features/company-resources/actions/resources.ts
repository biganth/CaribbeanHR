"use server";

import { createAction } from "@/lib/actions";
import { db, companyResources, employees } from "@poultry-pro/db";
import { eq, and, desc, asc, sql, ilike, or } from "drizzle-orm";
import {
  listResourcesSchema,
  listPortalResourcesSchema,
  getResourceSchema,
  createResourceSchema,
  updateResourceSchema,
  deleteResourceSchema,
} from "../schemas/resources";

// ---------------------------------------------------------------------------
// Admin: List all resources (with optional category/search/active filter)
// ---------------------------------------------------------------------------

export const listResources = createAction(
  listResourcesSchema,
  async (input, ctx) => {
    const conditions = [eq(companyResources.orgId, ctx.orgId)];

    if (input.category) {
      conditions.push(eq(companyResources.category, input.category));
    }

    if (input.isActive !== undefined) {
      conditions.push(eq(companyResources.isActive, input.isActive));
    }

    if (input.search) {
      conditions.push(
        or(
          ilike(companyResources.title, `%${input.search}%`),
          ilike(companyResources.description, `%${input.search}%`),
        )!,
      );
    }

    const [data, countResult] = await Promise.all([
      db
        .select()
        .from(companyResources)
        .where(and(...conditions))
        .orderBy(asc(companyResources.displayOrder), desc(companyResources.createdAt))
        .limit(input.limit)
        .offset(input.offset),
      db
        .select({ count: sql<number>`count(*)` })
        .from(companyResources)
        .where(and(...conditions)),
    ]);

    return {
      data,
      total: Number(countResult[0]?.count ?? 0),
    };
  },
  { permission: "hr_employees.read" },
);

// ---------------------------------------------------------------------------
// Portal: List active resources visible to current employee
// ---------------------------------------------------------------------------

export const listPortalResources = createAction(
  listPortalResourcesSchema,
  async (input, ctx) => {
    if (!ctx.employeeId) {
      throw new Error("No employee record linked to your account");
    }

    // Get employee's department and role for visibility filtering
    const [emp] = await db
      .select({
        departmentId: employees.departmentId,
      })
      .from(employees)
      .where(
        and(eq(employees.id, ctx.employeeId), eq(employees.orgId, ctx.orgId)),
      )
      .limit(1);

    if (!emp) {
      throw new Error("Employee record not found");
    }

    // Get user's role from context for role-based visibility
    const userRole = ctx.role ?? "employee";

    // Build base conditions: active resources in this org
    const baseConditions = [
      eq(companyResources.orgId, ctx.orgId),
      eq(companyResources.isActive, true),
    ];

    if (input.category) {
      baseConditions.push(eq(companyResources.category, input.category));
    }

    // Fetch all active resources and filter by visibility in application layer
    // This is simpler and more maintainable than complex SQL conditions for array containment
    const allResources = await db
      .select()
      .from(companyResources)
      .where(and(...baseConditions))
      .orderBy(
        desc(companyResources.isFeatured),
        asc(companyResources.displayOrder),
        desc(companyResources.createdAt),
      );

    // Filter by visibility
    const visibleResources = allResources.filter((resource) => {
      if (resource.visibility === "all") return true;

      if (resource.visibility === "department") {
        if (!emp.departmentId) return false;
        return resource.visibleToDepartments?.includes(emp.departmentId) ?? false;
      }

      if (resource.visibility === "role") {
        return resource.visibleToRoles?.includes(userRole) ?? false;
      }

      return false;
    });

    return { data: visibleResources };
  },
);

// ---------------------------------------------------------------------------
// Get a single resource
// ---------------------------------------------------------------------------

export const getResource = createAction(
  getResourceSchema,
  async (input, ctx) => {
    const [resource] = await db
      .select()
      .from(companyResources)
      .where(
        and(
          eq(companyResources.id, input.id),
          eq(companyResources.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!resource) {
      throw new Error("Resource not found");
    }

    return resource;
  },
  { permission: "hr_employees.read" },
);

// ---------------------------------------------------------------------------
// Create resource (admin)
// ---------------------------------------------------------------------------

export const createResource = createAction(
  createResourceSchema,
  async (input, ctx) => {
    const [resource] = await db
      .insert(companyResources)
      .values({
        title: input.title,
        description: input.description ?? null,
        url: input.url ?? null,
        category: input.category,
        icon: input.icon ?? null,
        visibility: input.visibility,
        visibleToDepartments: input.visibleToDepartments?.length
          ? input.visibleToDepartments
          : null,
        visibleToRoles: input.visibleToRoles?.length
          ? input.visibleToRoles
          : null,
        displayOrder: input.displayOrder,
        isFeatured: input.isFeatured,
        isActive: input.isActive,
        orgId: ctx.orgId,
      })
      .returning();

    return resource;
  },
  { permission: "hr_employees.read", revalidatePath: "/resources" },
);

// ---------------------------------------------------------------------------
// Update resource (admin)
// ---------------------------------------------------------------------------

export const updateResource = createAction(
  updateResourceSchema,
  async (input, ctx) => {
    const { id, ...updates } = input;

    const [existing] = await db
      .select({ id: companyResources.id })
      .from(companyResources)
      .where(
        and(
          eq(companyResources.id, id),
          eq(companyResources.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!existing) {
      throw new Error("Resource not found");
    }

    const setValues: Record<string, unknown> = {};
    if (updates.title !== undefined) setValues.title = updates.title;
    if (updates.description !== undefined) setValues.description = updates.description;
    if (updates.url !== undefined) setValues.url = updates.url;
    if (updates.category !== undefined) setValues.category = updates.category;
    if (updates.icon !== undefined) setValues.icon = updates.icon;
    if (updates.visibility !== undefined) setValues.visibility = updates.visibility;
    if (updates.visibleToDepartments !== undefined) {
      setValues.visibleToDepartments = updates.visibleToDepartments.length
        ? updates.visibleToDepartments
        : null;
    }
    if (updates.visibleToRoles !== undefined) {
      setValues.visibleToRoles = updates.visibleToRoles.length
        ? updates.visibleToRoles
        : null;
    }
    if (updates.displayOrder !== undefined) setValues.displayOrder = updates.displayOrder;
    if (updates.isFeatured !== undefined) setValues.isFeatured = updates.isFeatured;
    if (updates.isActive !== undefined) setValues.isActive = updates.isActive;

    const [updated] = await db
      .update(companyResources)
      .set(setValues)
      .where(
        and(
          eq(companyResources.id, id),
          eq(companyResources.orgId, ctx.orgId),
        ),
      )
      .returning();

    return updated;
  },
  { permission: "hr_employees.read", revalidatePath: "/resources" },
);

// ---------------------------------------------------------------------------
// Delete resource (admin)
// ---------------------------------------------------------------------------

export const deleteResource = createAction(
  deleteResourceSchema,
  async (input, ctx) => {
    const [existing] = await db
      .select({ id: companyResources.id })
      .from(companyResources)
      .where(
        and(
          eq(companyResources.id, input.id),
          eq(companyResources.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!existing) {
      throw new Error("Resource not found");
    }

    await db
      .delete(companyResources)
      .where(eq(companyResources.id, input.id));

    return { deleted: true };
  },
  { permission: "hr_employees.read", revalidatePath: "/resources" },
);
