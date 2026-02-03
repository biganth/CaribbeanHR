/**
 * Standard return type for all Server Actions wrapped with withAuth.
 *
 * Inspired by CloudSolar's createFormAction pattern — every action
 * returns a consistent shape so the UI layer can handle success,
 * field-level validation errors, and general errors uniformly.
 */
export type ActionState<T = void> = {
  success: boolean;
  data?: T;
  error?: string;
  fieldErrors?: Record<string, string[]>;
  metadata?: { executionTimeMs: number };
};
