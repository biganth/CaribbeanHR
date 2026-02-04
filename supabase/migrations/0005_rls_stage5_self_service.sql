-- RLS safety-net policies for Stage 5: Self-Service Portal tables
-- Primary authorization is handled in the TypeScript service layer (withAuth).
-- These policies provide tenant isolation and basic row-level restrictions.

-- ============================================================
-- hr_notifications
-- Users can read/update their own notifications only.
-- ============================================================
ALTER TABLE "hr_notifications" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_isolation_select"
  ON "hr_notifications"
  FOR SELECT
  USING (
    org_id = public.get_user_org_id()
    AND recipient_id = (SELECT auth.uid())
  );

CREATE POLICY "tenant_isolation_insert"
  ON "hr_notifications"
  FOR INSERT
  WITH CHECK (org_id = public.get_user_org_id());

CREATE POLICY "tenant_isolation_update"
  ON "hr_notifications"
  FOR UPDATE
  USING (
    org_id = public.get_user_org_id()
    AND recipient_id = (SELECT auth.uid())
  )
  WITH CHECK (org_id = public.get_user_org_id());

-- ============================================================
-- hr_notification_preferences
-- Users can read/update their own preferences only.
-- ============================================================
ALTER TABLE "hr_notification_preferences" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "own_preferences_select"
  ON "hr_notification_preferences"
  FOR SELECT
  USING (
    org_id = public.get_user_org_id()
    AND user_id = (SELECT auth.uid())
  );

CREATE POLICY "own_preferences_insert"
  ON "hr_notification_preferences"
  FOR INSERT
  WITH CHECK (
    org_id = public.get_user_org_id()
    AND user_id = (SELECT auth.uid())
  );

CREATE POLICY "own_preferences_update"
  ON "hr_notification_preferences"
  FOR UPDATE
  USING (
    org_id = public.get_user_org_id()
    AND user_id = (SELECT auth.uid())
  )
  WITH CHECK (
    org_id = public.get_user_org_id()
    AND user_id = (SELECT auth.uid())
  );

-- ============================================================
-- hr_profile_change_requests
-- Employees see own requests; HR/admin see all within tenant.
-- The TypeScript layer enforces the HR-vs-employee distinction.
-- RLS provides tenant isolation for all users.
-- ============================================================
ALTER TABLE "hr_profile_change_requests" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_isolation_select"
  ON "hr_profile_change_requests"
  FOR SELECT
  USING (org_id = public.get_user_org_id());

CREATE POLICY "tenant_isolation_insert"
  ON "hr_profile_change_requests"
  FOR INSERT
  WITH CHECK (org_id = public.get_user_org_id());

CREATE POLICY "tenant_isolation_update"
  ON "hr_profile_change_requests"
  FOR UPDATE
  USING (org_id = public.get_user_org_id())
  WITH CHECK (org_id = public.get_user_org_id());

-- ============================================================
-- hr_announcements
-- All authenticated users within the tenant can read published
-- announcements. HR can write (enforced in TypeScript layer).
-- ============================================================
ALTER TABLE "hr_announcements" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_isolation_select"
  ON "hr_announcements"
  FOR SELECT
  USING (org_id = public.get_user_org_id());

CREATE POLICY "tenant_isolation_insert"
  ON "hr_announcements"
  FOR INSERT
  WITH CHECK (org_id = public.get_user_org_id());

CREATE POLICY "tenant_isolation_update"
  ON "hr_announcements"
  FOR UPDATE
  USING (org_id = public.get_user_org_id())
  WITH CHECK (org_id = public.get_user_org_id());

-- ============================================================
-- hr_announcement_acknowledgments
-- Employees can read/create their own acknowledgments.
-- ============================================================
ALTER TABLE "hr_announcement_acknowledgments" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_isolation_select"
  ON "hr_announcement_acknowledgments"
  FOR SELECT
  USING (org_id = public.get_user_org_id());

CREATE POLICY "tenant_isolation_insert"
  ON "hr_announcement_acknowledgments"
  FOR INSERT
  WITH CHECK (org_id = public.get_user_org_id());

-- No UPDATE or DELETE — acknowledgments are immutable.

-- ============================================================
-- hr_directory_privacy
-- Employees can read/update their own privacy settings.
-- ============================================================
ALTER TABLE "hr_directory_privacy" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_isolation_select"
  ON "hr_directory_privacy"
  FOR SELECT
  USING (org_id = public.get_user_org_id());

CREATE POLICY "tenant_isolation_insert"
  ON "hr_directory_privacy"
  FOR INSERT
  WITH CHECK (org_id = public.get_user_org_id());

CREATE POLICY "tenant_isolation_update"
  ON "hr_directory_privacy"
  FOR UPDATE
  USING (org_id = public.get_user_org_id())
  WITH CHECK (org_id = public.get_user_org_id());

-- ============================================================
-- hr_company_resources
-- All authenticated users within the tenant can read active
-- resources. HR can write (enforced in TypeScript layer).
-- ============================================================
ALTER TABLE "hr_company_resources" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_isolation_select"
  ON "hr_company_resources"
  FOR SELECT
  USING (org_id = public.get_user_org_id());

CREATE POLICY "tenant_isolation_insert"
  ON "hr_company_resources"
  FOR INSERT
  WITH CHECK (org_id = public.get_user_org_id());

CREATE POLICY "tenant_isolation_update"
  ON "hr_company_resources"
  FOR UPDATE
  USING (org_id = public.get_user_org_id())
  WITH CHECK (org_id = public.get_user_org_id());

-- ============================================================
-- hr_self_service_actions
-- Employees can see their own audit trail.
-- HR/admin can see all within tenant (enforced in TypeScript).
-- RLS provides tenant isolation.
-- ============================================================
ALTER TABLE "hr_self_service_actions" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_isolation_select"
  ON "hr_self_service_actions"
  FOR SELECT
  USING (org_id = public.get_user_org_id());

CREATE POLICY "tenant_isolation_insert"
  ON "hr_self_service_actions"
  FOR INSERT
  WITH CHECK (org_id = public.get_user_org_id());

-- No UPDATE or DELETE — audit trail is immutable.
