-- Create audit_action enum type
CREATE TYPE audit_action AS ENUM ('INSERT', 'UPDATE', 'DELETE');

-- Create audit_log table
CREATE TABLE public.audit_log (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  org_id UUID NOT NULL,
  table_name VARCHAR(255) NOT NULL,
  record_id UUID NOT NULL,
  action audit_action NOT NULL,
  old_data JSONB,
  new_data JSONB,
  changed_fields TEXT[],
  user_id UUID,
  ip_address INET,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Indexes for querying audit logs
CREATE INDEX audit_log_table_name_record_id_idx ON public.audit_log (table_name, record_id);
CREATE INDEX audit_log_org_id_idx ON public.audit_log (org_id);
CREATE INDEX audit_log_created_at_idx ON public.audit_log (created_at);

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
