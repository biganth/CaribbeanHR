import { vi } from "vitest";

/**
 * Create a chainable mock that resolves to `result` when awaited or `.returning()` is called.
 */
export function createChain(result: unknown[] = []) {
  const chain: Record<string, any> = {};
  for (const m of [
    "from",
    "where",
    "orderBy",
    "limit",
    "offset",
    "leftJoin",
    "innerJoin",
    "rightJoin",
    "fullJoin",
    "set",
    "values",
    "onConflictDoUpdate",
    "onConflictDoNothing",
    "groupBy",
    "having",
  ]) {
    chain[m] = vi.fn(() => chain);
  }
  chain.returning = vi.fn(() => {
    const ret: Record<string, any> = {};
    ret.then = (resolve: (v: unknown) => void) => resolve(result);
    return ret;
  });
  chain.then = (resolve: (v: unknown) => void) => resolve(result);
  return chain;
}

/**
 * Create a shared mock db instance with `select`, `insert`, `update`, `delete`, `execute`,
 * and `transaction` support.
 *
 * Usage in test files:
 * ```ts
 * const { mockDb } = vi.hoisted(() => {
 *   const { createMockDb } = await import("../../../test-utils/mock-db");
 *   return { mockDb: createMockDb() };
 * });
 * ```
 *
 * Or more commonly, import and spread into vi.hoisted:
 * ```ts
 * const { mockDb, createChain } = vi.hoisted(() => {
 *   // ... use createMockDb / createChain
 * });
 * ```
 */
export function createMockDb() {
  const mockDb: Record<string, any> = {
    select: vi.fn(() => createChain()),
    insert: vi.fn(() => createChain()),
    update: vi.fn(() => createChain()),
    delete: vi.fn(() => createChain()),
    execute: vi.fn().mockResolvedValue([]),
    _createChain: createChain,
    transaction: vi.fn(async (callback: (tx: any) => Promise<any>) => {
      // tx is the same mockDb so tests can assert on it
      return callback(mockDb);
    }),
  };
  return mockDb;
}

/** Set up db.select() to return different results for each successive call */
export function mockSelectSequence(
  mockDb: Record<string, any>,
  ...results: unknown[][]
) {
  for (const result of results) {
    mockDb.select.mockReturnValueOnce(createChain(result));
  }
}

/** Set up db.insert().values().returning() to resolve with result */
export function mockInsertResult(
  mockDb: Record<string, any>,
  result: unknown[],
) {
  mockDb.insert.mockReturnValueOnce(createChain(result));
}

/** Set up db.update().set().where().returning() to resolve with result */
export function mockUpdateResult(
  mockDb: Record<string, any>,
  result: unknown[],
) {
  mockDb.update.mockReturnValueOnce(createChain(result));
}

/** Set up db.delete().where().returning() to resolve with result */
export function mockDeleteResult(
  mockDb: Record<string, any>,
  result: unknown[],
) {
  mockDb.delete.mockReturnValueOnce(createChain(result));
}

/**
 * Reset all mock call history and re-establish defaults.
 * Call in `beforeEach`.
 */
export function resetMockDb(mockDb: Record<string, any>) {
  mockDb.select.mockClear();
  mockDb.insert.mockClear();
  mockDb.update.mockClear();
  mockDb.delete.mockClear();
  mockDb.execute.mockClear();
  mockDb.transaction.mockClear();
  // Re-establish defaults
  mockDb.select.mockImplementation(() => createChain());
  mockDb.insert.mockImplementation(() => createChain());
  mockDb.update.mockImplementation(() => createChain());
  mockDb.delete.mockImplementation(() => createChain());
  mockDb.execute.mockResolvedValue([]);
  mockDb.transaction.mockImplementation(
    async (callback: (tx: any) => Promise<any>) => callback(mockDb),
  );
}
