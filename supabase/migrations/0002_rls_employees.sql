-- Enable RLS on employees
ALTER TABLE "hr_employees" ENABLE ROW LEVEL SECURITY;

-- SELECT policy: users can only see employees in their own org
CREATE POLICY "tenant_isolation_select"
  ON "hr_employees"
  FOR SELECT
  USING (org_id = public.get_user_org_id());

-- INSERT policy: users can only insert employees into their own org
CREATE POLICY "tenant_isolation_insert"
  ON "hr_employees"
  FOR INSERT
  WITH CHECK (org_id = public.get_user_org_id());

-- UPDATE policy: users can only update employees in their own org
CREATE POLICY "tenant_isolation_update"
  ON "hr_employees"
  FOR UPDATE
  USING (org_id = public.get_user_org_id())
  WITH CHECK (org_id = public.get_user_org_id());

-- No DELETE policy: soft deletes only (UPDATE sets deleted_at)
