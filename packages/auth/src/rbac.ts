import { eq, and, sql } from "drizzle-orm";
import type { Database } from "@poultry-pro/db";
import {
  userRoles,
  rolePermissions,
  permissions,
} from "@poultry-pro/db";

/**
 * Check if a user has a specific role (in any org).
 */
export async function hasRole(
  db: Database,
  userId: string,
  role: string,
): Promise<boolean> {
  const rows = await db
    .select({ role: userRoles.role })
    .from(userRoles)
    .where(and(
      eq(userRoles.userId, userId),
      sql`${userRoles.role} = ${role}`,
    ))
    .limit(1);

  return rows.length > 0;
}

/**
 * Get all permission strings (module.action) for a user,
 * resolved through user_roles → role_permissions → permissions.
 */
export async function getUserPermissions(
  db: Database,
  userId: string,
): Promise<string[]> {
  const rows = await db
    .select({
      module: permissions.module,
      action: permissions.action,
    })
    .from(userRoles)
    .innerJoin(rolePermissions, eq(userRoles.role, rolePermissions.role))
    .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
    .where(eq(userRoles.userId, userId));

  const perms: string[] = rows.map((r) => `${r.module}.${r.action}`);
  return [...new Set(perms)];
}

/**
 * Check if a user has a specific permission string (e.g. "hr_employees.read").
 */
export async function hasPermission(
  db: Database,
  userId: string,
  permission: string,
): Promise<boolean> {
  const [mod, action] = permission.split(".");
  if (!mod || !action) return false;

  const rows = await db
    .select({ id: permissions.id })
    .from(userRoles)
    .innerJoin(rolePermissions, eq(userRoles.role, rolePermissions.role))
    .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
    .where(
      and(
        eq(userRoles.userId, userId),
        sql`${permissions.module} = ${mod}`,
        sql`${permissions.action} = ${action}`,
      ),
    )
    .limit(1);

  return rows.length > 0;
}

/**
 * Check if a user can perform an action on a module.
 * Convenience wrapper around hasPermission.
 */
export async function canAccess(
  db: Database,
  userId: string,
  module: string,
  action: string,
): Promise<boolean> {
  return hasPermission(db, userId, `${module}.${action}`);
}
