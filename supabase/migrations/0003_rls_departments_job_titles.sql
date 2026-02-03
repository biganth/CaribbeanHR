-- Enable RLS on departments
ALTER TABLE "hr_departments" ENABLE ROW LEVEL SECURITY;

-- SELECT policy: users can only see departments in their own org
CREATE POLICY "tenant_isolation_select"
  ON "hr_departments"
  FOR SELECT
  USING (org_id = public.get_user_org_id());

-- INSERT policy: users can only insert departments into their own org
CREATE POLICY "tenant_isolation_insert"
  ON "hr_departments"
  FOR INSERT
  WITH CHECK (org_id = public.get_user_org_id());

-- UPDATE policy: users can only update departments in their own org
CREATE POLICY "tenant_isolation_update"
  ON "hr_departments"
  FOR UPDATE
  USING (org_id = public.get_user_org_id())
  WITH CHECK (org_id = public.get_user_org_id());

-- Enable RLS on job_titles
ALTER TABLE "hr_job_titles" ENABLE ROW LEVEL SECURITY;

-- SELECT policy: users can only see job_titles in their own org
CREATE POLICY "tenant_isolation_select"
  ON "hr_job_titles"
  FOR SELECT
  USING (org_id = public.get_user_org_id());

-- INSERT policy: users can only insert job_titles into their own org
CREATE POLICY "tenant_isolation_insert"
  ON "hr_job_titles"
  FOR INSERT
  WITH CHECK (org_id = public.get_user_org_id());

-- UPDATE policy: users can only update job_titles in their own org
CREATE POLICY "tenant_isolation_update"
  ON "hr_job_titles"
  FOR UPDATE
  USING (org_id = public.get_user_org_id())
  WITH CHECK (org_id = public.get_user_org_id());
