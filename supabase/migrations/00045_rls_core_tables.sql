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

-- audit_action enum, audit_log table, and indexes are created by Drizzle migration 0001.
-- Here we only add the trigger function and attach triggers.

-- Generic trigger function for auditing table changes
CREATE OR REPLACE FUNCTION public.audit_table_changes()
RETURNS TRIGGER AS $$
DECLARE
  v_changed_fields TEXT[];
  v_old_data JSONB;
  v_new_data JSONB;
  col TEXT;
BEGIN
  -- Determine old/new data based on operation
  IF TG_OP = 'DELETE' THEN
    v_old_data := row_to_json(OLD)::JSONB;
    v_new_data := NULL;
  ELSIF TG_OP = 'INSERT' THEN
    v_old_data := NULL;
    v_new_data := row_to_json(NEW)::JSONB;
  ELSE
    -- UPDATE: compute changed fields
    v_old_data := row_to_json(OLD)::JSONB;
    v_new_data := row_to_json(NEW)::JSONB;
    FOR col IN SELECT key FROM jsonb_each(v_new_data)
    LOOP
      IF v_old_data ->> col IS DISTINCT FROM v_new_data ->> col THEN
        v_changed_fields := array_append(v_changed_fields, col);
      END IF;
    END LOOP;
  END IF;

  INSERT INTO public.audit_log (
    table_name, record_id, action, old_data, new_data, changed_fields, user_id, org_id
  )
  VALUES (
    TG_TABLE_NAME,
    COALESCE(NEW.id, OLD.id),
    TG_OP::audit_action,
    v_old_data,
    v_new_data,
    v_changed_fields,
    auth.uid(),
    COALESCE(NEW.org_id, OLD.org_id)
  );

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Attach audit triggers to HR tables
CREATE TRIGGER audit_hr_employees
  AFTER INSERT OR UPDATE OR DELETE ON public.hr_employees
  FOR EACH ROW EXECUTE FUNCTION public.audit_table_changes();

CREATE TRIGGER audit_hr_departments
  AFTER INSERT OR UPDATE OR DELETE ON public.hr_departments
  FOR EACH ROW EXECUTE FUNCTION public.audit_table_changes();

CREATE TRIGGER audit_hr_job_titles
  AFTER INSERT OR UPDATE OR DELETE ON public.hr_job_titles
  FOR EACH ROW EXECUTE FUNCTION public.audit_table_changes();
