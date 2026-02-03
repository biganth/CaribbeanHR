import { describe, it, expect } from "vitest";
import { formatEmployeeNumber } from "../lib/employee-number";

describe("formatEmployeeNumber", () => {
  it("formats with default padding of 4", () => {
    expect(formatEmployeeNumber("CKM", 1)).toBe("CKM-0001");
    expect(formatEmployeeNumber("CKM", 26)).toBe("CKM-0026");
    expect(formatEmployeeNumber("EMP", 999)).toBe("EMP-0999");
  });

  it("formats with custom padding", () => {
    expect(formatEmployeeNumber("EMP", 1, 6)).toBe("EMP-000001");
    expect(formatEmployeeNumber("A", 42, 3)).toBe("A-042");
  });

  it("does not truncate numbers exceeding padding width", () => {
    expect(formatEmployeeNumber("EMP", 12345, 4)).toBe("EMP-12345");
    expect(formatEmployeeNumber("EMP", 100000, 4)).toBe("EMP-100000");
  });

  it("handles single-digit padding", () => {
    expect(formatEmployeeNumber("X", 5, 1)).toBe("X-5");
    expect(formatEmployeeNumber("X", 99, 1)).toBe("X-99");
  });

  it("works with various prefix styles", () => {
    expect(formatEmployeeNumber("CHICKMONT", 1, 4)).toBe("CHICKMONT-0001");
    expect(formatEmployeeNumber("PP", 7, 4)).toBe("PP-0007");
  });
});
