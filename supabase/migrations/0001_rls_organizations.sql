-- Helper function: extract org_id from JWT app_metadata (reusable by all tables)
CREATE OR REPLACE FUNCTION public.get_user_org_id()
RETURNS uuid AS $$
  SELECT (auth.jwt() -> 'app_metadata' ->> 'org_id')::uuid;
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Enable RLS on organizations
ALTER TABLE "organizations" ENABLE ROW LEVEL SECURITY;

-- SELECT policy: users can only see their own organization
CREATE POLICY "tenant_isolation_select"
  ON "organizations"
  FOR SELECT
  USING (id = public.get_user_org_id());

-- Service role bypasses RLS automatically (Supabase grants service_role
-- the ability to bypass RLS by default, no explicit policy needed).
