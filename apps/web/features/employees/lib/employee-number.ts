/**
 * Generate an employee number from a prefix and sequence number.
 *
 * @example
 * formatEmployeeNumber("CKM", 26, 4) // "CKM-0026"
 * formatEmployeeNumber("EMP", 1, 4)   // "EMP-0001"
 * formatEmployeeNumber("A", 12345, 4) // "A-12345" (exceeds padding, no truncation)
 */
export function formatEmployeeNumber(
  prefix: string,
  seq: number,
  padding: number = 4,
): string {
  const padded = String(seq).padStart(padding, "0");
  return `${prefix}-${padded}`;
}
