/**
 * Detect if we're running in local development mode.
 * Shared helper to avoid duplicating env detection logic.
 */
export function isLocalDev(): boolean {
  return (
    process.env.NODE_ENV === "development" ||
    process.env.NEXT_PUBLIC_SUPABASE_URL?.includes("localhost") === true
  );
}
