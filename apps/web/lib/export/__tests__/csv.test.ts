import { describe, it, expect } from "vitest";
import { escapeCsvField, toCsv } from "../csv";

describe("escapeCsvField", () => {
  it("returns basic string unchanged", () => {
    expect(escapeCsvField("hello")).toBe("hello");
  });

  it("wraps string containing comma in quotes", () => {
    expect(escapeCsvField("hello,world")).toBe('"hello,world"');
  });

  it("double-escapes double quotes and wraps in quotes", () => {
    expect(escapeCsvField('say "hi"')).toBe('"say ""hi"""');
  });

  it("wraps string containing newline in quotes", () => {
    expect(escapeCsvField("line1\nline2")).toBe('"line1\nline2"');
  });
});

describe("toCsv", () => {
  interface TestRow {
    name: string;
    age: number;
    email: string | null;
  }

  const columns = [
    { header: "Name", accessor: (r: TestRow) => r.name },
    { header: "Age", accessor: (r: TestRow) => r.age },
    { header: "Email", accessor: (r: TestRow) => r.email },
  ];

  it("produces empty string for null/undefined values", () => {
    const data: TestRow[] = [{ name: "Alice", age: 30, email: null }];
    const csv = toCsv(data, columns);
    expect(csv).toBe("Name,Age,Email\nAlice,30,");
  });

  it("generates full CSV with headers and multiple rows", () => {
    const data: TestRow[] = [
      { name: "Alice", age: 30, email: "alice@example.com" },
      { name: "Bob", age: 25, email: "bob@example.com" },
    ];
    const csv = toCsv(data, columns);
    expect(csv).toBe(
      "Name,Age,Email\nAlice,30,alice@example.com\nBob,25,bob@example.com",
    );
  });

  it("produces header-only CSV for empty data array", () => {
    const csv = toCsv([], columns);
    expect(csv).toBe("Name,Age,Email");
  });

  it("uses column accessor functions correctly", () => {
    interface Nested {
      user: { first: string; last: string };
      active: boolean;
    }

    const nestedColumns = [
      {
        header: "Full Name",
        accessor: (r: Nested) => `${r.user.first} ${r.user.last}`,
      },
      {
        header: "Status",
        accessor: (r: Nested) => (r.active ? "Active" : "Inactive"),
      },
    ];

    const data: Nested[] = [
      { user: { first: "Jane", last: "Doe" }, active: true },
    ];

    const csv = toCsv(data, nestedColumns);
    expect(csv).toBe("Full Name,Status\nJane Doe,Active");
  });
});
