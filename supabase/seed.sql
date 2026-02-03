-- Seed data for local development
-- Add INSERT statements here to populate the database with test data

-- ============================================================
-- Default permissions: module × action matrix
-- ============================================================
INSERT INTO permissions (id, name, description, module, action) VALUES
  -- hr_employees
  (gen_random_uuid(), 'hr_employees.create', 'Create employees', 'hr_employees', 'create'),
  (gen_random_uuid(), 'hr_employees.read', 'View employees', 'hr_employees', 'read'),
  (gen_random_uuid(), 'hr_employees.update', 'Update employees', 'hr_employees', 'update'),
  (gen_random_uuid(), 'hr_employees.delete', 'Delete employees', 'hr_employees', 'delete'),
  (gen_random_uuid(), 'hr_employees.approve', 'Approve employee actions', 'hr_employees', 'approve'),
  (gen_random_uuid(), 'hr_employees.export', 'Export employee data', 'hr_employees', 'export'),
  -- hr_departments
  (gen_random_uuid(), 'hr_departments.create', 'Create departments', 'hr_departments', 'create'),
  (gen_random_uuid(), 'hr_departments.read', 'View departments', 'hr_departments', 'read'),
  (gen_random_uuid(), 'hr_departments.update', 'Update departments', 'hr_departments', 'update'),
  (gen_random_uuid(), 'hr_departments.delete', 'Delete departments', 'hr_departments', 'delete'),
  (gen_random_uuid(), 'hr_departments.approve', 'Approve department actions', 'hr_departments', 'approve'),
  (gen_random_uuid(), 'hr_departments.export', 'Export department data', 'hr_departments', 'export'),
  -- time_off
  (gen_random_uuid(), 'time_off.create', 'Create time-off requests', 'time_off', 'create'),
  (gen_random_uuid(), 'time_off.read', 'View time-off requests', 'time_off', 'read'),
  (gen_random_uuid(), 'time_off.update', 'Update time-off requests', 'time_off', 'update'),
  (gen_random_uuid(), 'time_off.delete', 'Delete time-off requests', 'time_off', 'delete'),
  (gen_random_uuid(), 'time_off.approve', 'Approve time-off requests', 'time_off', 'approve'),
  (gen_random_uuid(), 'time_off.export', 'Export time-off data', 'time_off', 'export'),
  -- onboarding
  (gen_random_uuid(), 'onboarding.create', 'Create onboarding tasks', 'onboarding', 'create'),
  (gen_random_uuid(), 'onboarding.read', 'View onboarding tasks', 'onboarding', 'read'),
  (gen_random_uuid(), 'onboarding.update', 'Update onboarding tasks', 'onboarding', 'update'),
  (gen_random_uuid(), 'onboarding.delete', 'Delete onboarding tasks', 'onboarding', 'delete'),
  (gen_random_uuid(), 'onboarding.approve', 'Approve onboarding tasks', 'onboarding', 'approve'),
  (gen_random_uuid(), 'onboarding.export', 'Export onboarding data', 'onboarding', 'export'),
  -- documents
  (gen_random_uuid(), 'documents.create', 'Upload documents', 'documents', 'create'),
  (gen_random_uuid(), 'documents.read', 'View documents', 'documents', 'read'),
  (gen_random_uuid(), 'documents.update', 'Update documents', 'documents', 'update'),
  (gen_random_uuid(), 'documents.delete', 'Delete documents', 'documents', 'delete'),
  (gen_random_uuid(), 'documents.approve', 'Approve documents', 'documents', 'approve'),
  (gen_random_uuid(), 'documents.export', 'Export documents', 'documents', 'export'),
  -- reports
  (gen_random_uuid(), 'reports.create', 'Create reports', 'reports', 'create'),
  (gen_random_uuid(), 'reports.read', 'View reports', 'reports', 'read'),
  (gen_random_uuid(), 'reports.update', 'Update reports', 'reports', 'update'),
  (gen_random_uuid(), 'reports.delete', 'Delete reports', 'reports', 'delete'),
  (gen_random_uuid(), 'reports.approve', 'Approve reports', 'reports', 'approve'),
  (gen_random_uuid(), 'reports.export', 'Export reports', 'reports', 'export'),
  -- settings
  (gen_random_uuid(), 'settings.create', 'Create settings', 'settings', 'create'),
  (gen_random_uuid(), 'settings.read', 'View settings', 'settings', 'read'),
  (gen_random_uuid(), 'settings.update', 'Update settings', 'settings', 'update'),
  (gen_random_uuid(), 'settings.delete', 'Delete settings', 'settings', 'delete'),
  (gen_random_uuid(), 'settings.approve', 'Approve settings changes', 'settings', 'approve'),
  (gen_random_uuid(), 'settings.export', 'Export settings', 'settings', 'export')
ON CONFLICT (name) DO NOTHING;

-- ============================================================
-- Default role_permissions assignments
-- ============================================================

-- super_admin: all permissions
INSERT INTO role_permissions (role, permission_id, created_at)
SELECT 'super_admin', id, now()
FROM permissions
ON CONFLICT DO NOTHING;

-- admin: all permissions except settings.delete
INSERT INTO role_permissions (role, permission_id, created_at)
SELECT 'admin', id, now()
FROM permissions
WHERE name != 'settings.delete'
ON CONFLICT DO NOTHING;

-- hr_manager: hr_employees, hr_departments, time_off, onboarding, documents (all actions) + reports.read, reports.export
INSERT INTO role_permissions (role, permission_id, created_at)
SELECT 'hr_manager', id, now()
FROM permissions
WHERE module IN ('hr_employees', 'hr_departments', 'time_off', 'onboarding', 'documents')
   OR (module = 'reports' AND action IN ('read', 'create', 'export'))
ON CONFLICT DO NOTHING;

-- manager: read most modules, approve/export time_off, read hr_employees/hr_departments/documents/reports
INSERT INTO role_permissions (role, permission_id, created_at)
SELECT 'manager', id, now()
FROM permissions
WHERE (module = 'hr_employees' AND action IN ('read', 'update'))
   OR (module = 'hr_departments' AND action = 'read')
   OR (module = 'time_off' AND action IN ('read', 'create', 'approve', 'export'))
   OR (module = 'onboarding' AND action IN ('read', 'update'))
   OR (module = 'documents' AND action IN ('read', 'create'))
   OR (module = 'reports' AND action IN ('read', 'export'))
ON CONFLICT DO NOTHING;

-- employee: basic read + self-service actions
INSERT INTO role_permissions (role, permission_id, created_at)
SELECT 'employee', id, now()
FROM permissions
WHERE (module = 'hr_employees' AND action = 'read')
   OR (module = 'hr_departments' AND action = 'read')
   OR (module = 'time_off' AND action IN ('read', 'create'))
   OR (module = 'onboarding' AND action = 'read')
   OR (module = 'documents' AND action IN ('read', 'create'))
ON CONFLICT DO NOTHING;
