import { vi } from "vitest";

/**
 * Create a chainable mock that resolves to `result` when awaited.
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
 * Create a mock db instance with `select`, `insert`, `update`, `delete`,
 * `execute`, and `transaction` support.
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
      return callback(mockDb);
    }),
  };
  return mockDb;
}

/** Set up db.select() to return specific results for successive calls */
export function mockSelectSequence(
  mockDb: Record<string, any>,
  ...results: unknown[][]
) {
  for (const result of results) {
    mockDb.select.mockReturnValueOnce(createChain(result));
  }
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
  mockDb.select.mockImplementation(() => createChain());
  mockDb.insert.mockImplementation(() => createChain());
  mockDb.update.mockImplementation(() => createChain());
  mockDb.delete.mockImplementation(() => createChain());
  mockDb.execute.mockResolvedValue([]);
  mockDb.transaction.mockImplementation(
    async (callback: (tx: any) => Promise<any>) => callback(mockDb),
  );
}
