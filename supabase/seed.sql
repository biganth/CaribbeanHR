-- Seed data for local development
-- Add INSERT statements here to populate the database with test data

-- ============================================================
-- Organization: Chickmont Foods Ltd
-- ============================================================
INSERT INTO organizations (
  id, name, slug, domain, logo_url,
  address_line_1, address_line_2, city, state_province, country, postal_code,
  phone, email, timezone, currency, settings
) VALUES (
  '00000000-0000-0000-0000-000000000001',
  'Chickmont Foods Ltd',
  'chickmont-foods',
  'chickmontfoods.com',
  NULL,
  'Balls Plantation',
  NULL,
  'Oistins',
  'Christ Church',
  'Barbados',
  'BB15000',
  '246-418-8000',
  'info@chickmontfoods.com',
  'America/Barbados',
  'BBD',
  '{"date_format": "DD/MM/YYYY", "employee_number_prefix": "CKM", "employee_number_next": 1}'
) ON CONFLICT (slug) DO NOTHING;

-- ============================================================
-- Divisions
-- ============================================================
INSERT INTO hr_divisions (id, org_id, name, code, description, is_active) VALUES
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001',
   'Operations', 'OPS', 'Core poultry operations including hatching, broiler and layer farms, processing, and rendering', true),
  ('10000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001',
   'Sales & Distribution', 'SALES', 'Product sales, Chicken Galore retail depots, and island-wide distribution', true),
  ('10000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001',
   'Quality & Compliance', 'QA', 'Food safety (SQF/HACCP/ISO 9001), quality assurance, and regulatory compliance', true),
  ('10000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000001',
   'Corporate Services', 'CORP', 'Finance, HR, IT, legal, and general administration', true),
  ('10000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000001',
   'Feed Mill', 'FEED', 'Feed manufacturing and nutrition for broiler and layer flocks', true)
ON CONFLICT ON CONSTRAINT hr_divisions_org_id_code_unique DO NOTHING;

-- ============================================================
-- Locations
-- ============================================================
INSERT INTO hr_locations (id, org_id, name, address_line_1, city, parish, postal_code, country, phone, timezone, is_headquarters, is_active) VALUES
  ('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001',
   'Balls Plantation — Head Office & Processing Plant',
   'Balls Plantation', 'Oistins', 'Christ Church', 'BB15000', 'Barbados',
   '246-418-8000', 'America/Barbados', true, true),
  ('20000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001',
   'Lower Estate Hatchery',
   'Lower Estate', 'Bridgetown', 'St. Michael', 'BB11000', 'Barbados',
   '246-418-8010', 'America/Barbados', false, true),
  ('20000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001',
   'Greenland Broiler Farm',
   'Greenland', 'Greenland', 'St. Andrew', 'BB25000', 'Barbados',
   '246-418-8020', 'America/Barbados', false, true),
  ('20000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000001',
   'Brighton Layer Farm',
   'Brighton', 'Speightstown', 'St. Peter', 'BB26000', 'Barbados',
   '246-418-8030', 'America/Barbados', false, true),
  ('20000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000001',
   'Warrens Feed Mill',
   'Warrens', 'Warrens', 'St. Michael', 'BB22026', 'Barbados',
   '246-418-8040', 'America/Barbados', false, true)
ON CONFLICT DO NOTHING;

-- ============================================================
-- Departments (hierarchical)
-- ============================================================

-- Top-level departments
INSERT INTO hr_departments (id, org_id, name, code, description, parent_id, cost_center, is_active) VALUES
  -- Operations division departments
  ('30000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001',
   'Hatchery', 'HATCH', 'Day-old chick production and hatchery management', NULL, 'CC-OPS-100', true),
  ('30000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001',
   'Broiler Farms', 'BROILER', 'Broiler chicken growing operations', NULL, 'CC-OPS-200', true),
  ('30000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001',
   'Layer Farms', 'LAYER', 'Egg production and layer flock management', NULL, 'CC-OPS-300', true),
  ('30000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000001',
   'Processing', 'PROC', 'Slaughter, processing, and packaging of poultry products', NULL, 'CC-OPS-400', true),
  ('30000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000001',
   'Rendering', 'REND', 'By-product rendering and waste processing', NULL, 'CC-OPS-500', true),

  -- Sales & Distribution division departments
  ('30000000-0000-0000-0000-000000000006', '00000000-0000-0000-0000-000000000001',
   'Sales', 'SALES-D', 'Wholesale and institutional sales', NULL, 'CC-SLS-100', true),
  ('30000000-0000-0000-0000-000000000007', '00000000-0000-0000-0000-000000000001',
   'Chicken Galore Retail', 'RETAIL', 'Chicken Galore depot retail operations', NULL, 'CC-SLS-200', true),
  ('30000000-0000-0000-0000-000000000008', '00000000-0000-0000-0000-000000000001',
   'Distribution & Logistics', 'DIST', 'Cold chain delivery and fleet management', NULL, 'CC-SLS-300', true),

  -- Quality & Compliance division departments
  ('30000000-0000-0000-0000-000000000009', '00000000-0000-0000-0000-000000000001',
   'Quality Assurance', 'QA-D', 'SQF/HACCP/ISO 9001 compliance and laboratory testing', NULL, 'CC-QA-100', true),
  ('30000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000001',
   'Veterinary Services', 'VET', 'Flock health, biosecurity, and veterinary care', NULL, 'CC-QA-200', true),

  -- Corporate Services division departments
  ('30000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-000000000001',
   'Finance & Accounting', 'FIN', 'Financial reporting, accounts payable/receivable, payroll', NULL, 'CC-CORP-100', true),
  ('30000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001',
   'Human Resources', 'HR', 'Recruitment, employee relations, training, and benefits', NULL, 'CC-CORP-200', true),
  ('30000000-0000-0000-0000-000000000013', '00000000-0000-0000-0000-000000000001',
   'Information Technology', 'IT', 'IT infrastructure, systems, and support', NULL, 'CC-CORP-300', true),
  ('30000000-0000-0000-0000-000000000014', '00000000-0000-0000-0000-000000000001',
   'Administration', 'ADMIN', 'General administration, facilities, and office management', NULL, 'CC-CORP-400', true),

  -- Feed Mill division department
  ('30000000-0000-0000-0000-000000000015', '00000000-0000-0000-0000-000000000001',
   'Feed Production', 'FEEDPROD', 'Feed formulation, milling, and inventory', NULL, 'CC-FEED-100', true)
ON CONFLICT ON CONSTRAINT hr_departments_org_id_code_unique DO NOTHING;

-- Sub-departments (children)
INSERT INTO hr_departments (id, org_id, name, code, description, parent_id, cost_center, is_active) VALUES
  -- Processing sub-departments
  ('30000000-0000-0000-0000-000000000101', '00000000-0000-0000-0000-000000000001',
   'Kill Floor', 'PROC-KF', 'Live receiving, stunning, and slaughter', '30000000-0000-0000-0000-000000000004', 'CC-OPS-410', true),
  ('30000000-0000-0000-0000-000000000102', '00000000-0000-0000-0000-000000000001',
   'Cut-Up & Packaging', 'PROC-PKG', 'Deboning, portioning, and packaging', '30000000-0000-0000-0000-000000000004', 'CC-OPS-420', true),
  ('30000000-0000-0000-0000-000000000103', '00000000-0000-0000-0000-000000000001',
   'Cold Storage', 'PROC-CS', 'Blast freezing and cold storage management', '30000000-0000-0000-0000-000000000004', 'CC-OPS-430', true),

  -- Finance sub-departments
  ('30000000-0000-0000-0000-000000000104', '00000000-0000-0000-0000-000000000001',
   'Payroll', 'FIN-PAY', 'Employee payroll processing and tax filings', '30000000-0000-0000-0000-000000000011', 'CC-CORP-110', true),
  ('30000000-0000-0000-0000-000000000105', '00000000-0000-0000-0000-000000000001',
   'Purchasing', 'FIN-PURCH', 'Procurement of raw materials, equipment, and supplies', '30000000-0000-0000-0000-000000000011', 'CC-CORP-120', true)
ON CONFLICT ON CONSTRAINT hr_departments_org_id_code_unique DO NOTHING;

-- ============================================================
-- Job Titles (with BBD salary ranges)
-- ============================================================
INSERT INTO hr_job_titles (id, org_id, title, description, pay_grade, min_salary, max_salary, currency, department_id, is_active) VALUES
  -- Executive / Corporate
  ('40000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001',
   'General Manager', 'Overall management of company operations', 'E1', 250000.00, 400000.00, 'BBD', NULL, true),
  ('40000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001',
   'Operations Manager', 'Manages all farm and plant operations', 'E2', 180000.00, 280000.00, 'BBD', NULL, true),
  ('40000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001',
   'Sales & Distribution Manager', 'Manages sales team and distribution network', 'E2', 160000.00, 250000.00, 'BBD', '30000000-0000-0000-0000-000000000006', true),

  -- Processing
  ('40000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000001',
   'Processing Plant Supervisor', 'Supervises daily processing plant operations', 'M1', 90000.00, 130000.00, 'BBD', '30000000-0000-0000-0000-000000000004', true),
  ('40000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000001',
   'Processing Line Worker', 'Handles poultry processing tasks on the line', 'L1', 36000.00, 52000.00, 'BBD', '30000000-0000-0000-0000-000000000004', true),
  ('40000000-0000-0000-0000-000000000006', '00000000-0000-0000-0000-000000000001',
   'Cold Storage Technician', 'Operates and maintains cold storage and blast freezing equipment', 'L2', 42000.00, 60000.00, 'BBD', '30000000-0000-0000-0000-000000000103', true),

  -- Farms
  ('40000000-0000-0000-0000-000000000007', '00000000-0000-0000-0000-000000000001',
   'Farm Manager', 'Manages day-to-day farm operations and staff', 'M1', 85000.00, 120000.00, 'BBD', NULL, true),
  ('40000000-0000-0000-0000-000000000008', '00000000-0000-0000-0000-000000000001',
   'Farm Worker', 'General farm duties including feeding, watering, and flock monitoring', 'L1', 32000.00, 46000.00, 'BBD', NULL, true),
  ('40000000-0000-0000-0000-000000000009', '00000000-0000-0000-0000-000000000001',
   'Hatchery Technician', 'Operates incubators, monitors hatching, and manages chick dispatch', 'L2', 40000.00, 58000.00, 'BBD', '30000000-0000-0000-0000-000000000001', true),

  -- Quality
  ('40000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000001',
   'Quality Assurance Manager', 'Leads QA programme, manages SQF/HACCP/ISO audits', 'M2', 120000.00, 170000.00, 'BBD', '30000000-0000-0000-0000-000000000009', true),
  ('40000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-000000000001',
   'QA Inspector', 'Conducts product inspections and laboratory testing', 'L2', 50000.00, 72000.00, 'BBD', '30000000-0000-0000-0000-000000000009', true),
  ('40000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001',
   'Veterinarian', 'Provides veterinary care and biosecurity oversight', 'P1', 140000.00, 200000.00, 'BBD', '30000000-0000-0000-0000-000000000010', true),

  -- Sales & Distribution
  ('40000000-0000-0000-0000-000000000013', '00000000-0000-0000-0000-000000000001',
   'Sales Representative', 'Manages wholesale customer accounts and order fulfillment', 'L3', 55000.00, 80000.00, 'BBD', '30000000-0000-0000-0000-000000000006', true),
  ('40000000-0000-0000-0000-000000000014', '00000000-0000-0000-0000-000000000001',
   'Delivery Driver', 'Delivers products to customers across the island', 'L1', 36000.00, 50000.00, 'BBD', '30000000-0000-0000-0000-000000000008', true),
  ('40000000-0000-0000-0000-000000000015', '00000000-0000-0000-0000-000000000001',
   'Depot Attendant', 'Operates Chicken Galore retail depot, handles customer sales', 'L1', 32000.00, 45000.00, 'BBD', '30000000-0000-0000-0000-000000000007', true),

  -- Corporate Services
  ('40000000-0000-0000-0000-000000000016', '00000000-0000-0000-0000-000000000001',
   'HR Manager', 'Leads human resources function', 'M2', 110000.00, 160000.00, 'BBD', '30000000-0000-0000-0000-000000000012', true),
  ('40000000-0000-0000-0000-000000000017', '00000000-0000-0000-0000-000000000001',
   'Accountant', 'Handles financial reporting and general ledger', 'P1', 75000.00, 110000.00, 'BBD', '30000000-0000-0000-0000-000000000011', true),
  ('40000000-0000-0000-0000-000000000018', '00000000-0000-0000-0000-000000000001',
   'IT Support Specialist', 'Provides technical support and maintains IT systems', 'L3', 60000.00, 85000.00, 'BBD', '30000000-0000-0000-0000-000000000013', true),
  ('40000000-0000-0000-0000-000000000019', '00000000-0000-0000-0000-000000000001',
   'Administrative Assistant', 'General office administration and clerical support', 'L1', 34000.00, 48000.00, 'BBD', '30000000-0000-0000-0000-000000000014', true),

  -- Feed Mill
  ('40000000-0000-0000-0000-000000000020', '00000000-0000-0000-0000-000000000001',
   'Feed Mill Operator', 'Operates milling equipment and manages feed production runs', 'L2', 42000.00, 62000.00, 'BBD', '30000000-0000-0000-0000-000000000015', true),
  ('40000000-0000-0000-0000-000000000021', '00000000-0000-0000-0000-000000000001',
   'Nutritionist', 'Formulates feed rations for broiler and layer flocks', 'P1', 100000.00, 150000.00, 'BBD', '30000000-0000-0000-0000-000000000015', true)
ON CONFLICT DO NOTHING;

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
