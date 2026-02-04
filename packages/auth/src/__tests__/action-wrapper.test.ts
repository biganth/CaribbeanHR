import { describe, it, expect, beforeEach, vi } from "vitest";
import { createChain, drizzleOperators } from "../test-utils";

// --- Mocks -----------------------------------------------------------

const mockGetUser = vi.fn();

vi.mock("next/headers", () => ({
  cookies: vi.fn(async () => ({
    get: vi.fn((name: string) => ({ value: `cookie-${name}` })),
    set: vi.fn(),
    remove: vi.fn(),
  })),
}));

vi.mock("../supabase/server", () => ({
  createServerClient: vi.fn(() => ({
    auth: { getUser: mockGetUser },
  })),
}));

const mockHasPermission = vi.fn();
vi.mock("../rbac", () => ({
  hasPermission: (...args: unknown[]) => mockHasPermission(...args),
}));

// Mock profile query result — controls orgId resolution
let mockProfileResult: {
  orgId: string | null;
  employeeId: string | null;
  role: string;
}[] = [{ orgId: "org-456", employeeId: "emp-789", role: "employee" }];

// Build a flat chain that acts as both `db` and the query chain
const mockDb = createChain();
mockDb.select = vi.fn(() => mockDb);
mockDb.limit = vi.fn(() => mockProfileResult);

vi.mock("@poultry-pro/db", () => ({
  db: mockDb,
  profiles: {
    id: "profiles.id",
    orgId: "profiles.orgId",
    employeeId: "profiles.employeeId",
    role: "profiles.role",
  },
}));

vi.mock("drizzle-orm", () => drizzleOperators);

// --- Import after mocks ---------------------------------------------
import { withAuth } from "../action-wrapper";

// --- Helpers ---------------------------------------------------------

const fakeUser = {
  id: "user-123",
  email: "test@example.com",
  user_metadata: { full_name: "Test User" },
};

function makeAction<TInput, TOutput>(
  fn: (input: TInput, ctx: { userId: string; orgId: string }) => TOutput,
) {
  return vi.fn(fn);
}

// --- Tests -----------------------------------------------------------

describe("withAuth", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockProfileResult = [
      { orgId: "org-456", employeeId: "emp-789", role: "employee" },
    ];
    // Reset the mock chain methods
    mockDb.select.mockImplementation(() => mockDb);
    mockDb.from.mockImplementation(() => mockDb);
    mockDb.where.mockImplementation(() => mockDb);
    mockDb.limit.mockImplementation(() => mockProfileResult);
  });

  it("returns Unauthorized when no user session exists", async () => {
    mockGetUser.mockResolvedValue({ data: { user: null } });

    const action = makeAction(async () => "should not run");
    const wrapped = withAuth(action);

    const result = await wrapped("input");

    expect(result.success).toBe(false);
    expect(result.error).toBe("Unauthorized");
    expect(result.metadata?.executionTimeMs).toBeGreaterThanOrEqual(0);
    expect(action).not.toHaveBeenCalled();
  });

  it("returns error when user has no organization", async () => {
    mockGetUser.mockResolvedValue({ data: { user: fakeUser } });
    mockProfileResult = [];

    const action = makeAction(async () => "should not run");
    const wrapped = withAuth(action);

    const result = await wrapped("input");

    expect(result.success).toBe(false);
    expect(result.error).toBe("No organization found for user");
    expect(action).not.toHaveBeenCalled();
  });

  it("returns error when profile orgId is null", async () => {
    mockGetUser.mockResolvedValue({ data: { user: fakeUser } });
    mockProfileResult = [{ orgId: null, employeeId: null, role: "employee" }];

    const action = makeAction(async () => "should not run");
    const wrapped = withAuth(action);

    const result = await wrapped("input");

    expect(result.success).toBe(false);
    expect(result.error).toBe("No organization found for user");
    expect(action).not.toHaveBeenCalled();
  });

  it("calls the action and returns data on success", async () => {
    mockGetUser.mockResolvedValue({ data: { user: fakeUser } });

    const action = makeAction(async (input: string, ctx) => ({
      echo: input,
      userId: ctx.userId,
    }));
    const wrapped = withAuth(action);

    const result = await wrapped("hello");

    expect(result.success).toBe(true);
    expect(result.data).toEqual({ echo: "hello", userId: "user-123" });
    expect(result.metadata?.executionTimeMs).toBeGreaterThanOrEqual(0);
    expect(action).toHaveBeenCalledOnce();
  });

  it("passes AuthContext with correct fields including orgId", async () => {
    mockGetUser.mockResolvedValue({ data: { user: fakeUser } });

    const action = makeAction(async (_input: unknown, ctx) => ctx);
    const wrapped = withAuth(action);

    const result = await wrapped(null);

    expect(result.success).toBe(true);
    expect(result.data).toMatchObject({
      userId: "user-123",
      email: "test@example.com",
      orgId: "org-456",
    });
  });

  it("returns Forbidden when permission check fails", async () => {
    mockGetUser.mockResolvedValue({ data: { user: fakeUser } });
    mockHasPermission.mockResolvedValue(false);

    const action = makeAction(async () => "nope");
    const wrapped = withAuth(action, { permission: "hr_employees.delete" });

    const result = await wrapped("input");

    expect(result.success).toBe(false);
    expect(result.error).toBe("Forbidden");
    expect(action).not.toHaveBeenCalled();
  });

  it("proceeds when permission check passes", async () => {
    mockGetUser.mockResolvedValue({ data: { user: fakeUser } });
    mockHasPermission.mockResolvedValue(true);

    const action = makeAction(async () => "allowed");
    const wrapped = withAuth(action, { permission: "hr_employees.read" });

    const result = await wrapped("input");

    expect(result.success).toBe(true);
    expect(result.data).toBe("allowed");
    expect(mockHasPermission).toHaveBeenCalledWith(
      expect.anything(),
      "user-123",
      "hr_employees.read",
    );
  });

  it("catches action errors and returns ActionState with error", async () => {
    mockGetUser.mockResolvedValue({ data: { user: fakeUser } });

    const action = makeAction(async () => {
      throw new Error("DB connection failed");
    });
    const wrapped = withAuth(action);

    const result = await wrapped("input");

    expect(result.success).toBe(false);
    expect(result.error).toBe("DB connection failed");
    expect(result.metadata?.executionTimeMs).toBeGreaterThanOrEqual(0);
  });

  it("handles non-Error throws gracefully", async () => {
    mockGetUser.mockResolvedValue({ data: { user: fakeUser } });

    const action = makeAction(async () => {
      throw "string error"; // eslint-disable-line no-throw-literal
    });
    const wrapped = withAuth(action);

    const result = await wrapped("input");

    expect(result.success).toBe(false);
    expect(result.error).toBe("An unexpected error occurred");
  });

  it("tracks execution time in metadata", async () => {
    mockGetUser.mockResolvedValue({ data: { user: fakeUser } });

    const action = makeAction(async () => "ok");
    const wrapped = withAuth(action);

    const result = await wrapped("input");

    expect(result.metadata).toBeDefined();
    expect(typeof result.metadata?.executionTimeMs).toBe("number");
  });
});
