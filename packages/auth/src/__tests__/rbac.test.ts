import { describe, it, expect, vi } from "vitest";

// Mock drizzle-orm — provide eq/and/sql as identity functions for testing
vi.mock("drizzle-orm", () => ({
  eq: (a: unknown, b: unknown) => ({ op: "eq", a, b }),
  and: (...args: unknown[]) => ({ op: "and", args }),
  sql: (strings: TemplateStringsArray, ...values: unknown[]) => ({
    op: "sql",
    strings: [...strings],
    values,
  }),
}));

// Mock @poultry-pro/db schema tables — provide table references
vi.mock("@poultry-pro/db", () => ({
  userRoles: {
    userId: "userRoles.userId",
    role: "userRoles.role",
    orgId: "userRoles.orgId",
  },
  rolePermissions: {
    role: "rolePermissions.role",
    permissionId: "rolePermissions.permissionId",
  },
  permissions: {
    id: "permissions.id",
    module: "permissions.module",
    action: "permissions.action",
  },
}));

import { hasRole, hasPermission, canAccess, getUserPermissions } from "../rbac";

// Mock db that tracks queries
function createMockDb(returnRows: Record<string, unknown>[] = []) {
  const chainable = {
    select: vi.fn().mockReturnThis(),
    from: vi.fn().mockReturnThis(),
    innerJoin: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    limit: vi.fn().mockResolvedValue(returnRows),
  };
  // When no .limit() is called, the where() should resolve as thenable
  chainable.where.mockImplementation(() => {
    const proxy = {
      ...chainable,
      limit: vi.fn().mockResolvedValue(returnRows),
      then: (resolve: (v: unknown) => void) => resolve(returnRows),
    };
    return proxy;
  });
  chainable.select.mockReturnValue(chainable);
  return chainable as any;
}

describe("hasRole", () => {
  it("returns true when user has the role", async () => {
    const db = createMockDb([{ role: "admin" }]);
    const result = await hasRole(db, "user-1", "admin");
    expect(result).toBe(true);
  });

  it("returns false when user does not have the role", async () => {
    const db = createMockDb([]);
    const result = await hasRole(db, "user-1", "admin");
    expect(result).toBe(false);
  });
});

describe("hasPermission", () => {
  it("returns true when user has the permission", async () => {
    const db = createMockDb([{ id: "perm-1" }]);
    const result = await hasPermission(db, "user-1", "hr_employees.read");
    expect(result).toBe(true);
  });

  it("returns false when user lacks the permission", async () => {
    const db = createMockDb([]);
    const result = await hasPermission(db, "user-1", "hr_employees.delete");
    expect(result).toBe(false);
  });

  it("returns false for invalid permission format (no dot)", async () => {
    const db = createMockDb([]);
    const result = await hasPermission(db, "user-1", "invalid");
    expect(result).toBe(false);
  });

  it("returns false for empty string", async () => {
    const db = createMockDb([]);
    const result = await hasPermission(db, "user-1", "");
    expect(result).toBe(false);
  });
});

describe("canAccess", () => {
  it("delegates to hasPermission with module.action format", async () => {
    const db = createMockDb([{ id: "perm-1" }]);
    const result = await canAccess(db, "user-1", "hr_employees", "read");
    expect(result).toBe(true);
  });

  it("returns false when access denied", async () => {
    const db = createMockDb([]);
    const result = await canAccess(db, "user-1", "reports", "export");
    expect(result).toBe(false);
  });
});

describe("getUserPermissions", () => {
  it("returns deduplicated permission strings", async () => {
    const db = createMockDb([
      { module: "hr_employees", action: "read" },
      { module: "hr_employees", action: "read" }, // duplicate
      { module: "hr_employees", action: "update" },
      { module: "hr_departments", action: "read" },
    ]);
    const result = await getUserPermissions(db, "user-1");
    expect(result).toEqual(
      expect.arrayContaining([
        "hr_employees.read",
        "hr_employees.update",
        "hr_departments.read",
      ]),
    );
    expect(result).toHaveLength(3);
  });

  it("returns empty array when user has no roles", async () => {
    const db = createMockDb([]);
    const result = await getUserPermissions(db, "user-1");
    expect(result).toEqual([]);
  });
});
