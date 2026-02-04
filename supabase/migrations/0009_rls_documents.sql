-- RLS safety-net policies for Stage 6: Document Management tables + Storage buckets
-- Primary authorization is handled in the TypeScript service layer (withAuth / document-access.ts).
-- These policies provide tenant isolation as a safety net per ADR-003.

-- ============================================================
-- TABLE RLS: 9 document tables
-- ============================================================

-- ============================================================
-- hr_document_categories
-- All authenticated users within tenant can read categories.
-- HR can write (enforced in TypeScript layer).
-- ============================================================
ALTER TABLE "hr_document_categories" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_isolation_select"
  ON "hr_document_categories"
  FOR SELECT
  USING (org_id = public.get_user_org_id());

CREATE POLICY "tenant_isolation_insert"
  ON "hr_document_categories"
  FOR INSERT
  WITH CHECK (org_id = public.get_user_org_id());

CREATE POLICY "tenant_isolation_update"
  ON "hr_document_categories"
  FOR UPDATE
  USING (org_id = public.get_user_org_id())
  WITH CHECK (org_id = public.get_user_org_id());

-- ============================================================
-- hr_document_templates
-- All authenticated users within tenant can read templates.
-- HR can write (enforced in TypeScript layer).
-- ============================================================
ALTER TABLE "hr_document_templates" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_isolation_select"
  ON "hr_document_templates"
  FOR SELECT
  USING (org_id = public.get_user_org_id());

CREATE POLICY "tenant_isolation_insert"
  ON "hr_document_templates"
  FOR INSERT
  WITH CHECK (org_id = public.get_user_org_id());

CREATE POLICY "tenant_isolation_update"
  ON "hr_document_templates"
  FOR UPDATE
  USING (org_id = public.get_user_org_id())
  WITH CHECK (org_id = public.get_user_org_id());

-- ============================================================
-- hr_documents
-- Tenant isolation on the core documents table.
-- Fine-grained access (owner, grants, category visibility)
-- is enforced in the TypeScript layer.
-- ============================================================
ALTER TABLE "hr_documents" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_isolation_select"
  ON "hr_documents"
  FOR SELECT
  USING (org_id = public.get_user_org_id());

CREATE POLICY "tenant_isolation_insert"
  ON "hr_documents"
  FOR INSERT
  WITH CHECK (org_id = public.get_user_org_id());

CREATE POLICY "tenant_isolation_update"
  ON "hr_documents"
  FOR UPDATE
  USING (org_id = public.get_user_org_id())
  WITH CHECK (org_id = public.get_user_org_id());

-- ============================================================
-- hr_document_access
-- Grant records scoped to tenant.
-- ============================================================
ALTER TABLE "hr_document_access" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_isolation_select"
  ON "hr_document_access"
  FOR SELECT
  USING (org_id = public.get_user_org_id());

CREATE POLICY "tenant_isolation_insert"
  ON "hr_document_access"
  FOR INSERT
  WITH CHECK (org_id = public.get_user_org_id());

CREATE POLICY "tenant_isolation_update"
  ON "hr_document_access"
  FOR UPDATE
  USING (org_id = public.get_user_org_id())
  WITH CHECK (org_id = public.get_user_org_id());

CREATE POLICY "tenant_isolation_delete"
  ON "hr_document_access"
  FOR DELETE
  USING (org_id = public.get_user_org_id());

-- ============================================================
-- hr_document_access_log
-- Audit trail — append-only (no UPDATE or DELETE).
-- ============================================================
ALTER TABLE "hr_document_access_log" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_isolation_select"
  ON "hr_document_access_log"
  FOR SELECT
  USING (org_id = public.get_user_org_id());

CREATE POLICY "tenant_isolation_insert"
  ON "hr_document_access_log"
  FOR INSERT
  WITH CHECK (org_id = public.get_user_org_id());

-- No UPDATE or DELETE — audit trail is immutable.

-- ============================================================
-- hr_document_acknowledgments
-- Acknowledgments are append-only (no UPDATE or DELETE).
-- ============================================================
ALTER TABLE "hr_document_acknowledgments" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_isolation_select"
  ON "hr_document_acknowledgments"
  FOR SELECT
  USING (org_id = public.get_user_org_id());

CREATE POLICY "tenant_isolation_insert"
  ON "hr_document_acknowledgments"
  FOR INSERT
  WITH CHECK (org_id = public.get_user_org_id());

-- No UPDATE or DELETE — acknowledgments are immutable.

-- ============================================================
-- hr_signature_requests
-- E-signature workflow scoped to tenant.
-- ============================================================
ALTER TABLE "hr_signature_requests" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_isolation_select"
  ON "hr_signature_requests"
  FOR SELECT
  USING (org_id = public.get_user_org_id());

CREATE POLICY "tenant_isolation_insert"
  ON "hr_signature_requests"
  FOR INSERT
  WITH CHECK (org_id = public.get_user_org_id());

CREATE POLICY "tenant_isolation_update"
  ON "hr_signature_requests"
  FOR UPDATE
  USING (org_id = public.get_user_org_id())
  WITH CHECK (org_id = public.get_user_org_id());

-- ============================================================
-- hr_signature_request_recipients
-- Individual signer records scoped to tenant.
-- ============================================================
ALTER TABLE "hr_signature_request_recipients" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_isolation_select"
  ON "hr_signature_request_recipients"
  FOR SELECT
  USING (org_id = public.get_user_org_id());

CREATE POLICY "tenant_isolation_insert"
  ON "hr_signature_request_recipients"
  FOR INSERT
  WITH CHECK (org_id = public.get_user_org_id());

CREATE POLICY "tenant_isolation_update"
  ON "hr_signature_request_recipients"
  FOR UPDATE
  USING (org_id = public.get_user_org_id())
  WITH CHECK (org_id = public.get_user_org_id());

-- ============================================================
-- hr_document_expiration_alerts
-- Alert configuration scoped to tenant.
-- ============================================================
ALTER TABLE "hr_document_expiration_alerts" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "tenant_isolation_select"
  ON "hr_document_expiration_alerts"
  FOR SELECT
  USING (org_id = public.get_user_org_id());

CREATE POLICY "tenant_isolation_insert"
  ON "hr_document_expiration_alerts"
  FOR INSERT
  WITH CHECK (org_id = public.get_user_org_id());

CREATE POLICY "tenant_isolation_update"
  ON "hr_document_expiration_alerts"
  FOR UPDATE
  USING (org_id = public.get_user_org_id())
  WITH CHECK (org_id = public.get_user_org_id());

-- ============================================================
-- STORAGE RLS: 3 buckets (documents, profile-photos, signatures)
-- ============================================================
-- Storage policies use storage.foldername(name) to extract the
-- org-id prefix from the object path (e.g., "org-id/file.pdf").
-- The TypeScript layer enforces fine-grained document access;
-- these policies ensure cross-tenant isolation at the DB level.

-- ---- documents bucket (private) ----

CREATE POLICY "tenant_isolation_select"
  ON storage.objects
  FOR SELECT
  USING (
    bucket_id = 'documents'
    AND (storage.foldername(name))[1] = public.get_user_org_id()::text
  );

CREATE POLICY "tenant_isolation_insert"
  ON storage.objects
  FOR INSERT
  WITH CHECK (
    bucket_id = 'documents'
    AND (storage.foldername(name))[1] = public.get_user_org_id()::text
  );

CREATE POLICY "tenant_isolation_update"
  ON storage.objects
  FOR UPDATE
  USING (
    bucket_id = 'documents'
    AND (storage.foldername(name))[1] = public.get_user_org_id()::text
  );

CREATE POLICY "tenant_isolation_delete"
  ON storage.objects
  FOR DELETE
  USING (
    bucket_id = 'documents'
    AND (storage.foldername(name))[1] = public.get_user_org_id()::text
  );

-- ---- profile-photos bucket (public read, tenant-scoped write) ----

CREATE POLICY "public_read_profile_photos"
  ON storage.objects
  FOR SELECT
  USING (bucket_id = 'profile-photos');

CREATE POLICY "tenant_isolation_insert_profile_photos"
  ON storage.objects
  FOR INSERT
  WITH CHECK (
    bucket_id = 'profile-photos'
    AND (storage.foldername(name))[1] = public.get_user_org_id()::text
  );

CREATE POLICY "tenant_isolation_update_profile_photos"
  ON storage.objects
  FOR UPDATE
  USING (
    bucket_id = 'profile-photos'
    AND (storage.foldername(name))[1] = public.get_user_org_id()::text
  );

CREATE POLICY "tenant_isolation_delete_profile_photos"
  ON storage.objects
  FOR DELETE
  USING (
    bucket_id = 'profile-photos'
    AND (storage.foldername(name))[1] = public.get_user_org_id()::text
  );

-- ---- signatures bucket (private) ----

CREATE POLICY "tenant_isolation_select_signatures"
  ON storage.objects
  FOR SELECT
  USING (
    bucket_id = 'signatures'
    AND (storage.foldername(name))[1] = public.get_user_org_id()::text
  );

CREATE POLICY "tenant_isolation_insert_signatures"
  ON storage.objects
  FOR INSERT
  WITH CHECK (
    bucket_id = 'signatures'
    AND (storage.foldername(name))[1] = public.get_user_org_id()::text
  );

CREATE POLICY "tenant_isolation_update_signatures"
  ON storage.objects
  FOR UPDATE
  USING (
    bucket_id = 'signatures'
    AND (storage.foldername(name))[1] = public.get_user_org_id()::text
  );

CREATE POLICY "tenant_isolation_delete_signatures"
  ON storage.objects
  FOR DELETE
  USING (
    bucket_id = 'signatures'
    AND (storage.foldername(name))[1] = public.get_user_org_id()::text
  );
