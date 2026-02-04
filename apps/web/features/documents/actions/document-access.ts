"use server";

import { createAction } from "@/lib/actions";
import type { AuthContext } from "@poultry-pro/auth";
import {
  db,
  documents,
  documentAccess,
  documentAccessLog,
  documentCategories,
  employees,
} from "@poultry-pro/db";
import { eq, and, or, sql, desc, isNull } from "drizzle-orm";
import {
  ACCESS_TYPE_LEVEL,
  checkDocumentAccessSchema,
  grantDocumentAccessSchema,
  revokeDocumentAccessSchema,
  listDocumentAccessGrantsSchema,
  getDocumentAccessLogSchema,
} from "../schemas/document-access";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

/** Roles that bypass all document access control checks */
const BYPASS_ROLES = ["super_admin", "admin", "hr_manager"];

// ---------------------------------------------------------------------------
// Core access-checking logic (exported for use by other document actions)
// ---------------------------------------------------------------------------

/**
 * Three-tier document access check:
 *
 * 1. **Role bypass** — super_admin, admin, hr_manager can access everything
 * 2. **Owner check** — document owner can always access their own documents
 * 3. **Document-level grants** — explicit grants in hr_document_access
 *    (by employee, by department, or by role)
 * 4. **Category-level visibility** — if no document-level grant,
 *    fall back to the category's visibility setting
 * 5. **Default** — deny access
 *
 * Access types are hierarchical: manage > edit > download > view.
 * A grant of "edit" also satisfies "download" and "view".
 */
export async function checkAccess(
  documentId: string,
  requiredAccess: "view" | "download" | "edit" | "manage",
  ctx: AuthContext,
): Promise<boolean> {
  // 1. Role bypass
  if (BYPASS_ROLES.includes(ctx.role)) {
    return true;
  }

  // Fetch document with category visibility in a single query
  const [doc] = await db
    .select({
      id: documents.id,
      ownerEmployeeId: documents.ownerEmployeeId,
      categoryId: documents.categoryId,
      categoryVisibility: documentCategories.visibility,
    })
    .from(documents)
    .leftJoin(
      documentCategories,
      eq(documents.categoryId, documentCategories.id),
    )
    .where(
      and(eq(documents.id, documentId), eq(documents.orgId, ctx.orgId)),
    )
    .limit(1);

  if (!doc) {
    return false; // Document doesn't exist in this org
  }

  // 2. Owner check — document owners get full access to their own documents
  if (ctx.employeeId && doc.ownerEmployeeId === ctx.employeeId) {
    return true;
  }

  const requiredLevel = ACCESS_TYPE_LEVEL[requiredAccess];

  // 3. Document-level grants
  // Look up the employee's department for department-based grants
  let employeeDepartmentId: string | null = null;
  if (ctx.employeeId) {
    const [emp] = await db
      .select({ departmentId: employees.departmentId })
      .from(employees)
      .where(
        and(
          eq(employees.id, ctx.employeeId),
          eq(employees.orgId, ctx.orgId),
        ),
      )
      .limit(1);
    employeeDepartmentId = emp?.departmentId ?? null;
  }

  // Build conditions for matching grants
  const grantConditions = [
    eq(documentAccess.documentId, documentId),
    eq(documentAccess.orgId, ctx.orgId),
    // Not expired
    or(
      isNull(documentAccess.expiresAt),
      sql`${documentAccess.expiresAt} > now()`,
    ),
  ];

  // Match grants for this user: by employee, by department, or by role
  const matchConditions: ReturnType<typeof eq>[] = [];
  if (ctx.employeeId) {
    matchConditions.push(
      and(
        eq(documentAccess.granteeType, "employee"),
        eq(documentAccess.granteeEmployeeId, ctx.employeeId),
      )!,
    );
  }
  if (employeeDepartmentId) {
    matchConditions.push(
      and(
        eq(documentAccess.granteeType, "department"),
        eq(documentAccess.granteeDepartmentId, employeeDepartmentId),
      )!,
    );
  }
  // Role-based grants always checked
  matchConditions.push(
    and(
      eq(documentAccess.granteeType, "role"),
      eq(documentAccess.granteeRole, ctx.role),
    )!,
  );

  if (matchConditions.length > 0) {
    const grants = await db
      .select({ accessType: documentAccess.accessType })
      .from(documentAccess)
      .where(and(...grantConditions, or(...matchConditions)));

    // Check if any grant satisfies the required level (hierarchical)
    for (const grant of grants) {
      const grantLevel = ACCESS_TYPE_LEVEL[grant.accessType];
      if (grantLevel >= requiredLevel) {
        return true;
      }
    }
  }

  // 4. Category-level visibility fallback
  if (doc.categoryVisibility) {
    // Only applies to "view" level access (category visibility doesn't grant
    // edit/manage). For download we also allow category-level since viewing
    // a document implies ability to download it.
    if (requiredLevel <= ACCESS_TYPE_LEVEL.download) {
      switch (doc.categoryVisibility) {
        case "all_employees":
          // Any authenticated employee can view
          return !!ctx.employeeId;
        case "managers":
          return ctx.role === "manager" || BYPASS_ROLES.includes(ctx.role);
        case "hr_only":
          return BYPASS_ROLES.includes(ctx.role);
        case "admin_only":
          return ctx.role === "super_admin" || ctx.role === "admin";
      }
    }
  }

  // 5. Default: deny
  return false;
}

// ---------------------------------------------------------------------------
// Check document access (public server action)
// ---------------------------------------------------------------------------

export const checkDocumentAccess = createAction(
  checkDocumentAccessSchema,
  async (input, ctx) => {
    const hasAccess = await checkAccess(input.documentId, input.accessType, ctx);
    return { hasAccess };
  },
  { permission: "hr_employees.read" },
);

// ---------------------------------------------------------------------------
// Grant access to a document
// ---------------------------------------------------------------------------

export const grantDocumentAccess = createAction(
  grantDocumentAccessSchema,
  async (input, ctx) => {
    // Verify document exists in org
    const [doc] = await db
      .select({ id: documents.id })
      .from(documents)
      .where(
        and(
          eq(documents.id, input.documentId),
          eq(documents.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!doc) {
      throw new Error("Document not found");
    }

    // Require 'manage' access or bypass role to grant access
    const canManage = await checkAccess(input.documentId, "manage", ctx);
    if (!canManage) {
      throw new Error("You don't have permission to manage access for this document");
    }

    const [grant] = await db
      .insert(documentAccess)
      .values({
        documentId: input.documentId,
        granteeType: input.granteeType,
        granteeEmployeeId: input.granteeEmployeeId ?? null,
        granteeDepartmentId: input.granteeDepartmentId ?? null,
        granteeRole: input.granteeRole ?? null,
        accessType: input.accessType,
        expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
        orgId: ctx.orgId,
        grantedBy: ctx.userId,
      })
      .returning();

    return grant;
  },
  { permission: "hr_employees.create" },
);

// ---------------------------------------------------------------------------
// Revoke a specific access grant
// ---------------------------------------------------------------------------

export const revokeDocumentAccess = createAction(
  revokeDocumentAccessSchema,
  async (input, ctx) => {
    // Fetch the grant to verify org and get documentId
    const [grant] = await db
      .select({
        id: documentAccess.id,
        documentId: documentAccess.documentId,
      })
      .from(documentAccess)
      .where(
        and(
          eq(documentAccess.id, input.id),
          eq(documentAccess.orgId, ctx.orgId),
        ),
      )
      .limit(1);

    if (!grant) {
      throw new Error("Access grant not found");
    }

    // Require 'manage' access to revoke
    const canManage = await checkAccess(grant.documentId, "manage", ctx);
    if (!canManage) {
      throw new Error("You don't have permission to manage access for this document");
    }

    await db
      .delete(documentAccess)
      .where(eq(documentAccess.id, input.id));

    return { revoked: true };
  },
  { permission: "hr_employees.create" },
);

// ---------------------------------------------------------------------------
// List access grants for a document
// ---------------------------------------------------------------------------

export const listDocumentAccessGrants = createAction(
  listDocumentAccessGrantsSchema,
  async (input, ctx) => {
    // Require at least 'manage' access to see grants
    const canManage = await checkAccess(input.documentId, "manage", ctx);
    if (!canManage) {
      throw new Error("You don't have permission to view access grants for this document");
    }

    const grants = await db
      .select({
        id: documentAccess.id,
        documentId: documentAccess.documentId,
        granteeType: documentAccess.granteeType,
        granteeEmployeeId: documentAccess.granteeEmployeeId,
        granteeDepartmentId: documentAccess.granteeDepartmentId,
        granteeRole: documentAccess.granteeRole,
        accessType: documentAccess.accessType,
        expiresAt: documentAccess.expiresAt,
        grantedAt: documentAccess.grantedAt,
        grantedBy: documentAccess.grantedBy,
      })
      .from(documentAccess)
      .where(
        and(
          eq(documentAccess.documentId, input.documentId),
          eq(documentAccess.orgId, ctx.orgId),
        ),
      )
      .orderBy(desc(documentAccess.grantedAt));

    return grants;
  },
  { permission: "hr_employees.read" },
);

// ---------------------------------------------------------------------------
// Get access log for a document
// ---------------------------------------------------------------------------

export const getDocumentAccessLog = createAction(
  getDocumentAccessLogSchema,
  async (input, ctx) => {
    // Require 'manage' access to see the log
    const canManage = await checkAccess(input.documentId, "manage", ctx);
    if (!canManage) {
      throw new Error("You don't have permission to view the access log for this document");
    }

    const [logs, countResult] = await Promise.all([
      db
        .select({
          id: documentAccessLog.id,
          documentId: documentAccessLog.documentId,
          employeeId: documentAccessLog.employeeId,
          employeeFirstName: employees.firstName,
          employeeLastName: employees.lastName,
          action: documentAccessLog.action,
          ipAddress: documentAccessLog.ipAddress,
          accessedAt: documentAccessLog.accessedAt,
        })
        .from(documentAccessLog)
        .leftJoin(
          employees,
          eq(documentAccessLog.employeeId, employees.id),
        )
        .where(
          and(
            eq(documentAccessLog.documentId, input.documentId),
            eq(documentAccessLog.orgId, ctx.orgId),
          ),
        )
        .orderBy(desc(documentAccessLog.accessedAt))
        .limit(input.limit)
        .offset(input.offset),
      db
        .select({ count: sql<number>`count(*)` })
        .from(documentAccessLog)
        .where(
          and(
            eq(documentAccessLog.documentId, input.documentId),
            eq(documentAccessLog.orgId, ctx.orgId),
          ),
        ),
    ]);

    return {
      data: logs,
      total: Number(countResult[0]?.count ?? 0),
    };
  },
  { permission: "hr_employees.read" },
);
