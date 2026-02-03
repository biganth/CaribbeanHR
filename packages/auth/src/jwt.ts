import { createRemoteJWKSet, jwtVerify, type JWTPayload } from "jose";

/**
 * JWKS-based JWT verification for Supabase Auth tokens.
 *
 * Supabase now signs JWTs with asymmetric keys (ES256/RS256) and exposes
 * the public keys via a JWKS endpoint. This verifies tokens locally without
 * a network call to `auth.getUser()`.
 *
 * Use cases:
 * - Edge/proxy-level auth checks (fast, no Supabase round-trip)
 * - API route JWT validation
 * - Webhook signature verification
 *
 * Note: This only verifies the JWT signature and expiry. It does NOT refresh
 * the session. For session refresh, continue using `supabase.auth.getUser()`.
 */

let _jwks: ReturnType<typeof createRemoteJWKSet> | null = null;

function getJWKS() {
  if (_jwks) return _jwks;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!supabaseUrl) {
    throw new Error("Missing NEXT_PUBLIC_SUPABASE_URL env var");
  }

  const jwksUrl = new URL("/auth/v1/.well-known/jwks.json", supabaseUrl);
  _jwks = createRemoteJWKSet(jwksUrl);
  return _jwks;
}

export interface VerifiedJWT {
  payload: JWTPayload;
  sub: string;
  email?: string;
  role?: string;
}

/**
 * Verify a Supabase JWT using the project's JWKS endpoint.
 *
 * @param token - The raw JWT string (from cookie or Authorization header)
 * @returns The verified payload with typed fields, or null if invalid
 *
 * @example
 * ```ts
 * import { verifyJwt } from "@poultry-pro/auth";
 *
 * const result = await verifyJwt(tokenFromCookie);
 * if (!result) {
 *   return NextResponse.redirect("/login");
 * }
 * console.log(result.sub, result.email);
 * ```
 */
export async function verifyJwt(token: string): Promise<VerifiedJWT | null> {
  // Initialize JWKS outside try/catch — missing env var is a config error, not a bad token.
  const jwks = getJWKS();

  try {
    const { payload } = await jwtVerify(token, jwks, {
      // Supabase Auth sets the issuer to the auth endpoint URL
      issuer: `${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1`,
    });

    if (!payload.sub) return null;

    return {
      payload,
      sub: payload.sub,
      email: payload.email as string | undefined,
      role: payload.role as string | undefined,
    };
  } catch {
    // Invalid signature, expired, malformed, etc.
    return null;
  }
}

/**
 * Reset the cached JWKS instance. Useful for testing or after key rotation.
 */
export function resetJWKSCache() {
  _jwks = null;
}
