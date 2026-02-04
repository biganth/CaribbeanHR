import { describe, it, expect, vi } from "vitest";
import { createChain, drizzleOperators } from "../test-utils";

// Mock drizzle-orm with shared operators
vi.mock("drizzle-orm", () => drizzleOperators);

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

function createMockDb(returnRows: Record<string, unknown>[] = []) {
  const chain = createChain(returnRows);
  const db = {
    select: vi.fn(() => chain),
  };
  return db as any;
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
