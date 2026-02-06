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
  '{"date_format": "DD/MM/YYYY", "employee_number_prefix": "CKM", "employee_number_next_seq": 26, "employee_number_padding": 4}'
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

-- ============================================================
-- Employees (25 sample employees for Chickmont Foods)
-- ============================================================
-- Abbreviations used in IDs:
--   50000000-0000-0000-0000-0000000000XX = employee UUIDs
--   Org  = 00000000-0000-0000-0000-000000000001
--   Div  OPS=...01, SALES=...02, QA=...03, CORP=...04, FEED=...05
--   Loc  Balls=...01, Hatchery=...02, Broiler=...03, Layer=...04, Feed=...05
--   Dept see department IDs above (30000000-...)
--   Job  see job title IDs above (40000000-...)

-- Employee statuses spread: 19 active, 2 on_leave, 2 terminated, 2 contract/foreign workers
-- Hierarchy: GM → Ops Mgr / Sales Mgr / QA Mgr / HR Mgr → supervisors → workers

INSERT INTO hr_employees (
  id, org_id, employee_number, first_name, middle_name, last_name, preferred_name,
  date_of_birth, gender, marital_status, nationality,
  personal_email, work_email, personal_phone, work_phone, mobile_phone,
  hire_date, original_hire_date, termination_date,
  employment_status, employment_type,
  job_title_id, department_id, division_id, location_id, reports_to,
  salary_amount, salary_currency, pay_frequency, pay_type,
  national_id, nis_number, tax_id,
  work_permit_number, work_permit_expiry,
  emergency_contact_name, emergency_contact_relationship, emergency_contact_phone
) VALUES
  -- 1. General Manager (top of hierarchy)
  ('50000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001',
   'CKM-0001', 'David', 'Anthony', 'Browne', NULL,
   '1968-03-15', 'male', 'married', 'Barbadian',
   'david.browne@gmail.com', 'david.browne@chickmontfoods.com', '246-231-4001', '246-418-8001', '246-250-4001',
   '2005-06-01', '2005-06-01', NULL,
   'active', 'full_time',
   '40000000-0000-0000-0000-000000000001', NULL, NULL,
   '20000000-0000-0000-0000-000000000001', NULL,
   350000.00, 'BBD', 'monthly', 'salary',
   '198-683-015', 'NIS-100001', 'TIN-200001',
   NULL, NULL,
   'Margaret Browne', 'Wife', '246-231-4002'),

  -- 2. Operations Manager (reports to GM)
  ('50000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001',
   'CKM-0002', 'Shontelle', NULL, 'Cumberbatch', 'Shon',
   '1975-08-22', 'female', 'married', 'Barbadian',
   'shontelle.c@hotmail.com', 'shontelle.cumberbatch@chickmontfoods.com', '246-232-5010', '246-418-8002', '246-251-5010',
   '2008-01-15', '2008-01-15', NULL,
   'active', 'full_time',
   '40000000-0000-0000-0000-000000000002', NULL, '10000000-0000-0000-0000-000000000001',
   '20000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000001',
   240000.00, 'BBD', 'monthly', 'salary',
   '197-508-022', 'NIS-100002', 'TIN-200002',
   NULL, NULL,
   'Marcus Cumberbatch', 'Husband', '246-232-5011'),

  -- 3. Sales & Distribution Manager (reports to GM)
  ('50000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001',
   'CKM-0003', 'Ryan', 'Michael', 'Alleyne', NULL,
   '1980-11-05', 'male', 'single', 'Barbadian',
   'ryan.alleyne@gmail.com', 'ryan.alleyne@chickmontfoods.com', '246-233-6020', '246-418-8003', '246-252-6020',
   '2012-03-01', '2012-03-01', NULL,
   'active', 'full_time',
   '40000000-0000-0000-0000-000000000003', '30000000-0000-0000-0000-000000000006', '10000000-0000-0000-0000-000000000002',
   '20000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000001',
   200000.00, 'BBD', 'monthly', 'salary',
   '198-011-005', 'NIS-100003', 'TIN-200003',
   NULL, NULL,
   'Jennifer Alleyne', 'Mother', '246-233-6021'),

  -- 4. QA Manager (reports to GM)
  ('50000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000001',
   'CKM-0004', 'Keisha', 'Ann', 'Worrell', NULL,
   '1978-04-18', 'female', 'divorced', 'Barbadian',
   'keisha.worrell@yahoo.com', 'keisha.worrell@chickmontfoods.com', '246-234-7030', '246-418-8004', '246-253-7030',
   '2010-09-01', '2010-09-01', NULL,
   'active', 'full_time',
   '40000000-0000-0000-0000-000000000010', '30000000-0000-0000-0000-000000000009', '10000000-0000-0000-0000-000000000003',
   '20000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000001',
   155000.00, 'BBD', 'monthly', 'salary',
   '197-804-018', 'NIS-100004', 'TIN-200004',
   NULL, NULL,
   'Sandra Worrell', 'Mother', '246-234-7031'),

  -- 5. HR Manager (reports to GM)
  ('50000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000001',
   'CKM-0005', 'Tamara', NULL, 'Haynes', 'Tammy',
   '1982-07-30', 'female', 'married', 'Barbadian',
   'tamara.haynes@gmail.com', 'tamara.haynes@chickmontfoods.com', '246-235-8040', '246-418-8005', '246-254-8040',
   '2014-05-01', '2014-05-01', NULL,
   'active', 'full_time',
   '40000000-0000-0000-0000-000000000016', '30000000-0000-0000-0000-000000000012', '10000000-0000-0000-0000-000000000004',
   '20000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000001',
   140000.00, 'BBD', 'monthly', 'salary',
   '198-207-030', 'NIS-100005', 'TIN-200005',
   NULL, NULL,
   'Derrick Haynes', 'Husband', '246-235-8041'),

  -- 6. Processing Plant Supervisor (reports to Ops Mgr)
  ('50000000-0000-0000-0000-000000000006', '00000000-0000-0000-0000-000000000001',
   'CKM-0006', 'Andre', 'Karl', 'Blackman', NULL,
   '1985-01-12', 'male', 'married', 'Barbadian',
   'andre.blackman@hotmail.com', 'andre.blackman@chickmontfoods.com', '246-236-9050', '246-418-8006', '246-255-9050',
   '2015-02-15', '2015-02-15', NULL,
   'active', 'full_time',
   '40000000-0000-0000-0000-000000000004', '30000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000001',
   '20000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000002',
   110000.00, 'BBD', 'monthly', 'salary',
   '198-501-012', 'NIS-100006', 'TIN-200006',
   NULL, NULL,
   'Denise Blackman', 'Wife', '246-236-9051'),

  -- 7. Farm Manager — Broiler (reports to Ops Mgr)
  ('50000000-0000-0000-0000-000000000007', '00000000-0000-0000-0000-000000000001',
   'CKM-0007', 'Carlton', NULL, 'Brathwaite', NULL,
   '1979-12-03', 'male', 'married', 'Barbadian',
   'carlton.b@gmail.com', 'carlton.brathwaite@chickmontfoods.com', '246-237-0060', '246-418-8020', '246-256-0060',
   '2009-08-01', '2009-08-01', NULL,
   'active', 'full_time',
   '40000000-0000-0000-0000-000000000007', '30000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001',
   '20000000-0000-0000-0000-000000000003', '50000000-0000-0000-0000-000000000002',
   100000.00, 'BBD', 'monthly', 'salary',
   '197-912-003', 'NIS-100007', 'TIN-200007',
   NULL, NULL,
   'Patricia Brathwaite', 'Wife', '246-237-0061'),

  -- 8. Farm Manager — Layer (reports to Ops Mgr)
  ('50000000-0000-0000-0000-000000000008', '00000000-0000-0000-0000-000000000001',
   'CKM-0008', 'Alicia', 'Marie', 'King', NULL,
   '1983-05-20', 'female', 'single', 'Barbadian',
   'alicia.king@yahoo.com', 'alicia.king@chickmontfoods.com', '246-238-1070', '246-418-8030', '246-257-1070',
   '2016-01-10', '2016-01-10', NULL,
   'active', 'full_time',
   '40000000-0000-0000-0000-000000000007', '30000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000001',
   '20000000-0000-0000-0000-000000000004', '50000000-0000-0000-0000-000000000002',
   95000.00, 'BBD', 'monthly', 'salary',
   '198-305-020', 'NIS-100008', 'TIN-200008',
   NULL, NULL,
   'George King', 'Father', '246-238-1071'),

  -- 9. Processing Line Worker (reports to Plant Supervisor)
  ('50000000-0000-0000-0000-000000000009', '00000000-0000-0000-0000-000000000001',
   'CKM-0009', 'Dwayne', NULL, 'Griffith', NULL,
   '1992-09-14', 'male', 'single', 'Barbadian',
   'dwayne.griffith@gmail.com', 'dwayne.griffith@chickmontfoods.com', '246-239-2080', NULL, '246-258-2080',
   '2019-04-01', '2019-04-01', NULL,
   'active', 'full_time',
   '40000000-0000-0000-0000-000000000005', '30000000-0000-0000-0000-000000000101', '10000000-0000-0000-0000-000000000001',
   '20000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000006',
   44000.00, 'BBD', 'biweekly', 'hourly',
   '199-209-014', 'NIS-100009', 'TIN-200009',
   NULL, NULL,
   'Sharon Griffith', 'Mother', '246-239-2081'),

  -- 10. Processing Line Worker (reports to Plant Supervisor) — ON LEAVE (maternity)
  ('50000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000001',
   'CKM-0010', 'Sade', NULL, 'Hunte', NULL,
   '1990-02-28', 'female', 'married', 'Barbadian',
   'sade.hunte@hotmail.com', 'sade.hunte@chickmontfoods.com', '246-240-3090', NULL, '246-259-3090',
   '2018-07-15', '2018-07-15', NULL,
   'on_leave', 'full_time',
   '40000000-0000-0000-0000-000000000005', '30000000-0000-0000-0000-000000000102', '10000000-0000-0000-0000-000000000001',
   '20000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000006',
   46000.00, 'BBD', 'biweekly', 'hourly',
   '199-002-028', 'NIS-100010', 'TIN-200010',
   NULL, NULL,
   'Trevor Hunte', 'Husband', '246-240-3091'),

  -- 11. Cold Storage Technician (reports to Plant Supervisor)
  ('50000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-000000000001',
   'CKM-0011', 'Jason', 'Peter', 'Sandiford', NULL,
   '1988-06-07', 'male', 'single', 'Barbadian',
   'jason.sandiford@gmail.com', 'jason.sandiford@chickmontfoods.com', '246-241-4100', NULL, '246-260-4100',
   '2020-03-01', '2020-03-01', NULL,
   'active', 'full_time',
   '40000000-0000-0000-0000-000000000006', '30000000-0000-0000-0000-000000000103', '10000000-0000-0000-0000-000000000001',
   '20000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000006',
   52000.00, 'BBD', 'biweekly', 'salary',
   '198-806-007', 'NIS-100011', 'TIN-200011',
   NULL, NULL,
   'Brenda Sandiford', 'Mother', '246-241-4101'),

  -- 12. Farm Worker — Broiler (reports to Broiler Farm Mgr)
  ('50000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001',
   'CKM-0012', 'Rondell', NULL, 'Prescod', NULL,
   '1995-03-25', 'male', 'single', 'Barbadian',
   'rondell.prescod@yahoo.com', 'rondell.prescod@chickmontfoods.com', '246-242-5110', NULL, '246-261-5110',
   '2021-06-01', '2021-06-01', NULL,
   'active', 'full_time',
   '40000000-0000-0000-0000-000000000008', '30000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001',
   '20000000-0000-0000-0000-000000000003', '50000000-0000-0000-0000-000000000007',
   38000.00, 'BBD', 'biweekly', 'hourly',
   '199-503-025', 'NIS-100012', 'TIN-200012',
   NULL, NULL,
   'Karen Prescod', 'Mother', '246-242-5111'),

  -- 13. Farm Worker — Broiler (reports to Broiler Farm Mgr) — TERMINATED
  ('50000000-0000-0000-0000-000000000013', '00000000-0000-0000-0000-000000000001',
   'CKM-0013', 'Jamal', 'Winston', 'Clarke', NULL,
   '1993-10-10', 'male', 'single', 'Barbadian',
   'jamal.clarke@gmail.com', 'jamal.clarke@chickmontfoods.com', '246-243-6120', NULL, '246-262-6120',
   '2020-01-06', '2020-01-06', '2025-08-30',
   'terminated', 'full_time',
   '40000000-0000-0000-0000-000000000008', '30000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001',
   '20000000-0000-0000-0000-000000000003', '50000000-0000-0000-0000-000000000007',
   36000.00, 'BBD', 'biweekly', 'hourly',
   '199-310-010', 'NIS-100013', 'TIN-200013',
   NULL, NULL,
   'Wendy Clarke', 'Mother', '246-243-6121'),

  -- 14. Farm Worker — Layer (reports to Layer Farm Mgr)
  ('50000000-0000-0000-0000-000000000014', '00000000-0000-0000-0000-000000000001',
   'CKM-0014', 'Natasha', NULL, 'Beckles', 'Tasha',
   '1991-12-19', 'female', 'married', 'Barbadian',
   'natasha.beckles@hotmail.com', 'natasha.beckles@chickmontfoods.com', '246-244-7130', NULL, '246-263-7130',
   '2017-09-15', '2017-09-15', NULL,
   'active', 'full_time',
   '40000000-0000-0000-0000-000000000008', '30000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000001',
   '20000000-0000-0000-0000-000000000004', '50000000-0000-0000-0000-000000000008',
   40000.00, 'BBD', 'biweekly', 'hourly',
   '199-112-019', 'NIS-100014', 'TIN-200014',
   NULL, NULL,
   'Brian Beckles', 'Husband', '246-244-7131'),

  -- 15. Hatchery Technician (reports to Ops Mgr)
  ('50000000-0000-0000-0000-000000000015', '00000000-0000-0000-0000-000000000001',
   'CKM-0015', 'Michelle', 'Rose', 'Walcott', NULL,
   '1987-08-03', 'female', 'single', 'Barbadian',
   'michelle.walcott@gmail.com', 'michelle.walcott@chickmontfoods.com', '246-245-8140', '246-418-8010', '246-264-8140',
   '2013-11-01', '2013-11-01', NULL,
   'active', 'full_time',
   '40000000-0000-0000-0000-000000000009', '30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001',
   '20000000-0000-0000-0000-000000000002', '50000000-0000-0000-0000-000000000002',
   50000.00, 'BBD', 'biweekly', 'salary',
   '198-708-003', 'NIS-100015', 'TIN-200015',
   NULL, NULL,
   'Grace Walcott', 'Mother', '246-245-8141'),

  -- 16. QA Inspector (reports to QA Mgr)
  ('50000000-0000-0000-0000-000000000016', '00000000-0000-0000-0000-000000000001',
   'CKM-0016', 'Kevin', NULL, 'Jordan', NULL,
   '1989-04-22', 'male', 'married', 'Barbadian',
   'kevin.jordan@yahoo.com', 'kevin.jordan@chickmontfoods.com', '246-246-9150', '246-418-8004', '246-265-9150',
   '2019-01-07', '2019-01-07', NULL,
   'active', 'full_time',
   '40000000-0000-0000-0000-000000000011', '30000000-0000-0000-0000-000000000009', '10000000-0000-0000-0000-000000000003',
   '20000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000004',
   62000.00, 'BBD', 'biweekly', 'salary',
   '198-904-022', 'NIS-100016', 'TIN-200016',
   NULL, NULL,
   'Susan Jordan', 'Wife', '246-246-9151'),

  -- 17. Veterinarian (reports to QA Mgr) — Foreign worker with permit
  ('50000000-0000-0000-0000-000000000017', '00000000-0000-0000-0000-000000000001',
   'CKM-0017', 'Rajesh', NULL, 'Patel', 'Raj',
   '1981-10-15', 'male', 'married', 'Trinidadian',
   'raj.patel@gmail.com', 'rajesh.patel@chickmontfoods.com', '246-247-0160', '246-418-8004', '246-266-0160',
   '2022-02-01', '2022-02-01', NULL,
   'active', 'full_time',
   '40000000-0000-0000-0000-000000000012', '30000000-0000-0000-0000-000000000010', '10000000-0000-0000-0000-000000000003',
   '20000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000004',
   170000.00, 'BBD', 'monthly', 'salary',
   NULL, 'NIS-100017', 'TIN-200017',
   'WP-2022-0451', '2027-01-31',
   'Priya Patel', 'Wife', '246-247-0161'),

  -- 18. Sales Representative (reports to Sales Mgr)
  ('50000000-0000-0000-0000-000000000018', '00000000-0000-0000-0000-000000000001',
   'CKM-0018', 'Crystal', NULL, 'Bynoe', NULL,
   '1994-06-11', 'female', 'single', 'Barbadian',
   'crystal.bynoe@hotmail.com', 'crystal.bynoe@chickmontfoods.com', '246-248-1170', '246-418-8003', '246-267-1170',
   '2020-08-03', '2020-08-03', NULL,
   'active', 'full_time',
   '40000000-0000-0000-0000-000000000013', '30000000-0000-0000-0000-000000000006', '10000000-0000-0000-0000-000000000002',
   '20000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000003',
   65000.00, 'BBD', 'monthly', 'salary',
   '199-406-011', 'NIS-100018', 'TIN-200018',
   NULL, NULL,
   'Diane Bynoe', 'Mother', '246-248-1171'),

  -- 19. Delivery Driver (reports to Sales Mgr)
  ('50000000-0000-0000-0000-000000000019', '00000000-0000-0000-0000-000000000001',
   'CKM-0019', 'Henderson', NULL, 'Sobers', 'Hendo',
   '1986-01-28', 'male', 'married', 'Barbadian',
   'henderson.sobers@gmail.com', 'henderson.sobers@chickmontfoods.com', '246-249-2180', NULL, '246-268-2180',
   '2016-11-01', '2016-11-01', NULL,
   'active', 'full_time',
   '40000000-0000-0000-0000-000000000014', '30000000-0000-0000-0000-000000000008', '10000000-0000-0000-0000-000000000002',
   '20000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000003',
   42000.00, 'BBD', 'biweekly', 'hourly',
   '198-601-028', 'NIS-100019', 'TIN-200019',
   NULL, NULL,
   'Valerie Sobers', 'Wife', '246-249-2181'),

  -- 20. Depot Attendant — Chicken Galore (reports to Sales Mgr) — ON LEAVE (medical)
  ('50000000-0000-0000-0000-000000000020', '00000000-0000-0000-0000-000000000001',
   'CKM-0020', 'Tricia', NULL, 'Inniss', NULL,
   '1996-09-05', 'female', 'single', 'Barbadian',
   'tricia.inniss@yahoo.com', 'tricia.inniss@chickmontfoods.com', '246-250-3190', NULL, '246-269-3190',
   '2022-05-16', '2022-05-16', NULL,
   'on_leave', 'full_time',
   '40000000-0000-0000-0000-000000000015', '30000000-0000-0000-0000-000000000007', '10000000-0000-0000-0000-000000000002',
   '20000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000003',
   36000.00, 'BBD', 'biweekly', 'hourly',
   '199-609-005', 'NIS-100020', 'TIN-200020',
   NULL, NULL,
   'Mark Inniss', 'Brother', '246-250-3191'),

  -- 21. Accountant (reports to GM — no Finance head seeded)
  ('50000000-0000-0000-0000-000000000021', '00000000-0000-0000-0000-000000000001',
   'CKM-0021', 'Nicole', 'Anne', 'Springer', NULL,
   '1984-11-30', 'female', 'married', 'Barbadian',
   'nicole.springer@gmail.com', 'nicole.springer@chickmontfoods.com', '246-251-4200', '246-418-8007', '246-270-4200',
   '2017-03-01', '2017-03-01', NULL,
   'active', 'full_time',
   '40000000-0000-0000-0000-000000000017', '30000000-0000-0000-0000-000000000011', '10000000-0000-0000-0000-000000000004',
   '20000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000001',
   90000.00, 'BBD', 'monthly', 'salary',
   '198-411-030', 'NIS-100021', 'TIN-200021',
   NULL, NULL,
   'Robert Springer', 'Husband', '246-251-4201'),

  -- 22. IT Support Specialist (reports to GM)
  ('50000000-0000-0000-0000-000000000022', '00000000-0000-0000-0000-000000000001',
   'CKM-0022', 'Damian', NULL, 'Sealy', NULL,
   '1997-02-14', 'male', 'single', 'Barbadian',
   'damian.sealy@hotmail.com', 'damian.sealy@chickmontfoods.com', '246-252-5210', '246-418-8008', '246-271-5210',
   '2023-09-01', '2023-09-01', NULL,
   'active', 'full_time',
   '40000000-0000-0000-0000-000000000018', '30000000-0000-0000-0000-000000000013', '10000000-0000-0000-0000-000000000004',
   '20000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000001',
   70000.00, 'BBD', 'monthly', 'salary',
   '199-702-014', 'NIS-100022', 'TIN-200022',
   NULL, NULL,
   'Joan Sealy', 'Mother', '246-252-5211'),

  -- 23. Administrative Assistant (reports to HR Mgr)
  ('50000000-0000-0000-0000-000000000023', '00000000-0000-0000-0000-000000000001',
   'CKM-0023', 'Sherry-Ann', NULL, 'Goodridge', 'Sherry',
   '1999-05-08', 'female', 'single', 'Barbadian',
   'sherryann.g@gmail.com', 'sherryann.goodridge@chickmontfoods.com', '246-253-6220', NULL, '246-272-6220',
   '2024-01-15', '2024-01-15', NULL,
   'active', 'full_time',
   '40000000-0000-0000-0000-000000000019', '30000000-0000-0000-0000-000000000014', '10000000-0000-0000-0000-000000000004',
   '20000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000005',
   38000.00, 'BBD', 'biweekly', 'salary',
   '199-905-008', 'NIS-100023', 'TIN-200023',
   NULL, NULL,
   'Pauline Goodridge', 'Mother', '246-253-6221'),

  -- 24. Feed Mill Operator (reports to Ops Mgr) — TERMINATED
  ('50000000-0000-0000-0000-000000000024', '00000000-0000-0000-0000-000000000001',
   'CKM-0024', 'Ricardo', 'James', 'Holder', NULL,
   '1990-07-22', 'male', 'single', 'Barbadian',
   'ricardo.holder@yahoo.com', 'ricardo.holder@chickmontfoods.com', '246-254-7230', NULL, '246-273-7230',
   '2019-10-01', '2019-10-01', '2025-11-15',
   'terminated', 'full_time',
   '40000000-0000-0000-0000-000000000020', '30000000-0000-0000-0000-000000000015', '10000000-0000-0000-0000-000000000005',
   '20000000-0000-0000-0000-000000000005', '50000000-0000-0000-0000-000000000002',
   48000.00, 'BBD', 'biweekly', 'salary',
   '199-007-022', 'NIS-100024', 'TIN-200024',
   NULL, NULL,
   'Sandra Holder', 'Mother', '246-254-7231'),

  -- 25. Nutritionist (reports to Ops Mgr) — Contract worker from Guyana
  ('50000000-0000-0000-0000-000000000025', '00000000-0000-0000-0000-000000000001',
   'CKM-0025', 'Patricia', NULL, 'Williams', 'Pat',
   '1976-03-10', 'female', 'widowed', 'Guyanese',
   'pat.williams@gmail.com', 'patricia.williams@chickmontfoods.com', '246-255-8240', '246-418-8040', '246-274-8240',
   '2024-06-01', '2024-06-01', NULL,
   'active', 'contract',
   '40000000-0000-0000-0000-000000000021', '30000000-0000-0000-0000-000000000015', '10000000-0000-0000-0000-000000000005',
   '20000000-0000-0000-0000-000000000005', '50000000-0000-0000-0000-000000000002',
   120000.00, 'BBD', 'monthly', 'salary',
   NULL, 'NIS-100025', 'TIN-200025',
   'WP-2024-0892', '2026-05-31',
   'Jerome Williams', 'Son', '246-255-8241')
ON CONFLICT DO NOTHING;

-- ============================================================
-- Employee Addresses (home addresses across Barbados parishes)
-- ============================================================
INSERT INTO hr_employee_addresses (
  id, org_id, employee_id, address_type, address_line_1, address_line_2,
  city, parish, postal_code, country, is_primary
) VALUES
  ('60000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001',
   '50000000-0000-0000-0000-000000000001', 'home',
   '14 Coral Ridge Drive', NULL, 'Holetown', 'St. James', 'BB24000', 'Barbados', true),
  ('60000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001',
   '50000000-0000-0000-0000-000000000002', 'home',
   '8 Pine Gardens', 'Lot 12', 'Bridgetown', 'St. Michael', 'BB11000', 'Barbados', true),
  ('60000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001',
   '50000000-0000-0000-0000-000000000003', 'home',
   '22 Hastings Main Road', 'Apt 3B', 'Hastings', 'Christ Church', 'BB15000', 'Barbados', true),
  ('60000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000001',
   '50000000-0000-0000-0000-000000000004', 'home',
   '5 Rendezvous Hill', NULL, 'Oistins', 'Christ Church', 'BB15000', 'Barbados', true),
  ('60000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000001',
   '50000000-0000-0000-0000-000000000005', 'home',
   '31 Rockley New Road', NULL, 'Rockley', 'Christ Church', 'BB15000', 'Barbados', true),
  ('60000000-0000-0000-0000-000000000006', '00000000-0000-0000-0000-000000000001',
   '50000000-0000-0000-0000-000000000006', 'home',
   '17 Warrens Terrace', NULL, 'Warrens', 'St. Michael', 'BB22026', 'Barbados', true),
  ('60000000-0000-0000-0000-000000000007', '00000000-0000-0000-0000-000000000001',
   '50000000-0000-0000-0000-000000000007', 'home',
   '3 Belleplaine Road', NULL, 'Belleplaine', 'St. Andrew', 'BB25000', 'Barbados', true),
  ('60000000-0000-0000-0000-000000000008', '00000000-0000-0000-0000-000000000001',
   '50000000-0000-0000-0000-000000000008', 'home',
   '9 Six Men''s Bay', NULL, 'Speightstown', 'St. Peter', 'BB26000', 'Barbados', true),
  ('60000000-0000-0000-0000-000000000009', '00000000-0000-0000-0000-000000000001',
   '50000000-0000-0000-0000-000000000009', 'home',
   '45 Eagle Hall Road', NULL, 'Eagle Hall', 'St. Michael', 'BB11000', 'Barbados', true),
  ('60000000-0000-0000-0000-000000000010', '00000000-0000-0000-0000-000000000001',
   '50000000-0000-0000-0000-000000000010', 'home',
   '12 Sargeant Street', NULL, 'Bridgetown', 'St. Michael', 'BB11000', 'Barbados', true),
  ('60000000-0000-0000-0000-000000000011', '00000000-0000-0000-0000-000000000001',
   '50000000-0000-0000-0000-000000000011', 'home',
   '7 Maxwell Coast Road', NULL, 'Maxwell', 'Christ Church', 'BB15000', 'Barbados', true),
  ('60000000-0000-0000-0000-000000000012', '00000000-0000-0000-0000-000000000001',
   '50000000-0000-0000-0000-000000000012', 'home',
   '19 Chalky Mount', NULL, 'Chalky Mount', 'St. Andrew', 'BB25000', 'Barbados', true),
  ('60000000-0000-0000-0000-000000000013', '00000000-0000-0000-0000-000000000001',
   '50000000-0000-0000-0000-000000000013', 'home',
   '28 Black Rock Main Road', NULL, 'Black Rock', 'St. Michael', 'BB11000', 'Barbados', true),
  ('60000000-0000-0000-0000-000000000014', '00000000-0000-0000-0000-000000000001',
   '50000000-0000-0000-0000-000000000014', 'home',
   '6 Mile & a Quarter', NULL, 'Mile & a Quarter', 'St. Peter', 'BB26000', 'Barbados', true),
  ('60000000-0000-0000-0000-000000000015', '00000000-0000-0000-0000-000000000001',
   '50000000-0000-0000-0000-000000000015', 'home',
   '33 Martindales Road', NULL, 'Bridgetown', 'St. Michael', 'BB11000', 'Barbados', true),
  ('60000000-0000-0000-0000-000000000016', '00000000-0000-0000-0000-000000000001',
   '50000000-0000-0000-0000-000000000016', 'home',
   '11 Dover Beach', NULL, 'Dover', 'Christ Church', 'BB15000', 'Barbados', true),
  ('60000000-0000-0000-0000-000000000017', '00000000-0000-0000-0000-000000000001',
   '50000000-0000-0000-0000-000000000017', 'home',
   '2 Sunset Crest', 'Unit 5', 'Holetown', 'St. James', 'BB24000', 'Barbados', true),
  ('60000000-0000-0000-0000-000000000018', '00000000-0000-0000-0000-000000000001',
   '50000000-0000-0000-0000-000000000018', 'home',
   '16 Worthing View', NULL, 'Worthing', 'Christ Church', 'BB15000', 'Barbados', true),
  ('60000000-0000-0000-0000-000000000019', '00000000-0000-0000-0000-000000000001',
   '50000000-0000-0000-0000-000000000019', 'home',
   '24 Bush Hall', NULL, 'Bush Hall', 'St. Michael', 'BB11000', 'Barbados', true),
  ('60000000-0000-0000-0000-000000000020', '00000000-0000-0000-0000-000000000001',
   '50000000-0000-0000-0000-000000000020', 'home',
   '8 Silver Sands', NULL, 'Silver Sands', 'Christ Church', 'BB15000', 'Barbados', true),
  ('60000000-0000-0000-0000-000000000021', '00000000-0000-0000-0000-000000000001',
   '50000000-0000-0000-0000-000000000021', 'home',
   '15 Graeme Hall Terrace', NULL, 'Graeme Hall', 'Christ Church', 'BB15000', 'Barbados', true),
  ('60000000-0000-0000-0000-000000000022', '00000000-0000-0000-0000-000000000001',
   '50000000-0000-0000-0000-000000000022', 'home',
   '42 Deacons Road', NULL, 'Deacons', 'St. Michael', 'BB11000', 'Barbados', true),
  ('60000000-0000-0000-0000-000000000023', '00000000-0000-0000-0000-000000000001',
   '50000000-0000-0000-0000-000000000023', 'home',
   '10 Cane Garden', NULL, 'Cane Garden', 'St. Thomas', 'BB22000', 'Barbados', true),
  ('60000000-0000-0000-0000-000000000024', '00000000-0000-0000-0000-000000000001',
   '50000000-0000-0000-0000-000000000024', 'home',
   '37 Baxter''s Road', NULL, 'Bridgetown', 'St. Michael', 'BB11000', 'Barbados', true),
  ('60000000-0000-0000-0000-000000000025', '00000000-0000-0000-0000-000000000001',
   '50000000-0000-0000-0000-000000000025', 'home',
   '4 Paynes Bay', 'Villa 2', 'Paynes Bay', 'St. James', 'BB24000', 'Barbados', true)
ON CONFLICT DO NOTHING;

-- ============================================================
-- Employment History — initial hire records for all employees
-- ============================================================
INSERT INTO hr_employment_history (
  id, employee_id, effective_date, change_type,
  new_job_title_id, new_department_id, new_location_id, new_reports_to,
  new_salary, new_employment_status,
  reason, notes, org_id
) VALUES
  (gen_random_uuid(), '50000000-0000-0000-0000-000000000001', '2005-06-01', 'hire',
   '40000000-0000-0000-0000-000000000001', NULL, '20000000-0000-0000-0000-000000000001', NULL,
   350000.00, 'active',
   'Initial hire', 'General Manager — founding leadership team', '00000000-0000-0000-0000-000000000001'),

  (gen_random_uuid(), '50000000-0000-0000-0000-000000000002', '2008-01-15', 'hire',
   '40000000-0000-0000-0000-000000000002', NULL, '20000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000001',
   240000.00, 'active',
   'Initial hire', 'Operations Manager', '00000000-0000-0000-0000-000000000001'),

  (gen_random_uuid(), '50000000-0000-0000-0000-000000000003', '2012-03-01', 'hire',
   '40000000-0000-0000-0000-000000000003', '30000000-0000-0000-0000-000000000006', '20000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000001',
   200000.00, 'active',
   'Initial hire', 'Sales & Distribution Manager', '00000000-0000-0000-0000-000000000001'),

  (gen_random_uuid(), '50000000-0000-0000-0000-000000000004', '2010-09-01', 'hire',
   '40000000-0000-0000-0000-000000000010', '30000000-0000-0000-0000-000000000009', '20000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000001',
   155000.00, 'active',
   'Initial hire', 'QA Manager', '00000000-0000-0000-0000-000000000001'),

  (gen_random_uuid(), '50000000-0000-0000-0000-000000000005', '2014-05-01', 'hire',
   '40000000-0000-0000-0000-000000000016', '30000000-0000-0000-0000-000000000012', '20000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000001',
   140000.00, 'active',
   'Initial hire', 'HR Manager', '00000000-0000-0000-0000-000000000001'),

  (gen_random_uuid(), '50000000-0000-0000-0000-000000000006', '2015-02-15', 'hire',
   '40000000-0000-0000-0000-000000000004', '30000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000002',
   110000.00, 'active',
   'Initial hire', 'Processing Plant Supervisor', '00000000-0000-0000-0000-000000000001'),

  (gen_random_uuid(), '50000000-0000-0000-0000-000000000007', '2009-08-01', 'hire',
   '40000000-0000-0000-0000-000000000007', '30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000003', '50000000-0000-0000-0000-000000000002',
   100000.00, 'active',
   'Initial hire', 'Broiler Farm Manager', '00000000-0000-0000-0000-000000000001'),

  (gen_random_uuid(), '50000000-0000-0000-0000-000000000008', '2016-01-10', 'hire',
   '40000000-0000-0000-0000-000000000007', '30000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000004', '50000000-0000-0000-0000-000000000002',
   95000.00, 'active',
   'Initial hire', 'Layer Farm Manager', '00000000-0000-0000-0000-000000000001'),

  (gen_random_uuid(), '50000000-0000-0000-0000-000000000009', '2019-04-01', 'hire',
   '40000000-0000-0000-0000-000000000005', '30000000-0000-0000-0000-000000000101', '20000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000006',
   44000.00, 'active',
   'Initial hire', 'Processing Line Worker — Kill Floor', '00000000-0000-0000-0000-000000000001'),

  (gen_random_uuid(), '50000000-0000-0000-0000-000000000010', '2018-07-15', 'hire',
   '40000000-0000-0000-0000-000000000005', '30000000-0000-0000-0000-000000000102', '20000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000006',
   46000.00, 'active',
   'Initial hire', 'Processing Line Worker — Cut-Up & Packaging', '00000000-0000-0000-0000-000000000001'),

  (gen_random_uuid(), '50000000-0000-0000-0000-000000000011', '2020-03-01', 'hire',
   '40000000-0000-0000-0000-000000000006', '30000000-0000-0000-0000-000000000103', '20000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000006',
   52000.00, 'active',
   'Initial hire', 'Cold Storage Technician', '00000000-0000-0000-0000-000000000001'),

  (gen_random_uuid(), '50000000-0000-0000-0000-000000000012', '2021-06-01', 'hire',
   '40000000-0000-0000-0000-000000000008', '30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000003', '50000000-0000-0000-0000-000000000007',
   38000.00, 'active',
   'Initial hire', 'Broiler Farm Worker', '00000000-0000-0000-0000-000000000001'),

  (gen_random_uuid(), '50000000-0000-0000-0000-000000000013', '2020-01-06', 'hire',
   '40000000-0000-0000-0000-000000000008', '30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000003', '50000000-0000-0000-0000-000000000007',
   36000.00, 'active',
   'Initial hire', 'Broiler Farm Worker', '00000000-0000-0000-0000-000000000001'),

  (gen_random_uuid(), '50000000-0000-0000-0000-000000000014', '2017-09-15', 'hire',
   '40000000-0000-0000-0000-000000000008', '30000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000004', '50000000-0000-0000-0000-000000000008',
   40000.00, 'active',
   'Initial hire', 'Layer Farm Worker', '00000000-0000-0000-0000-000000000001'),

  (gen_random_uuid(), '50000000-0000-0000-0000-000000000015', '2013-11-01', 'hire',
   '40000000-0000-0000-0000-000000000009', '30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000002', '50000000-0000-0000-0000-000000000002',
   50000.00, 'active',
   'Initial hire', 'Hatchery Technician', '00000000-0000-0000-0000-000000000001'),

  (gen_random_uuid(), '50000000-0000-0000-0000-000000000016', '2019-01-07', 'hire',
   '40000000-0000-0000-0000-000000000011', '30000000-0000-0000-0000-000000000009', '20000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000004',
   62000.00, 'active',
   'Initial hire', 'QA Inspector', '00000000-0000-0000-0000-000000000001'),

  (gen_random_uuid(), '50000000-0000-0000-0000-000000000017', '2022-02-01', 'hire',
   '40000000-0000-0000-0000-000000000012', '30000000-0000-0000-0000-000000000010', '20000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000004',
   170000.00, 'active',
   'Initial hire', 'Veterinarian — recruited from Trinidad', '00000000-0000-0000-0000-000000000001'),

  (gen_random_uuid(), '50000000-0000-0000-0000-000000000018', '2020-08-03', 'hire',
   '40000000-0000-0000-0000-000000000013', '30000000-0000-0000-0000-000000000006', '20000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000003',
   65000.00, 'active',
   'Initial hire', 'Sales Representative', '00000000-0000-0000-0000-000000000001'),

  (gen_random_uuid(), '50000000-0000-0000-0000-000000000019', '2016-11-01', 'hire',
   '40000000-0000-0000-0000-000000000014', '30000000-0000-0000-0000-000000000008', '20000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000003',
   42000.00, 'active',
   'Initial hire', 'Delivery Driver', '00000000-0000-0000-0000-000000000001'),

  (gen_random_uuid(), '50000000-0000-0000-0000-000000000020', '2022-05-16', 'hire',
   '40000000-0000-0000-0000-000000000015', '30000000-0000-0000-0000-000000000007', '20000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000003',
   36000.00, 'active',
   'Initial hire', 'Chicken Galore Depot Attendant', '00000000-0000-0000-0000-000000000001'),

  (gen_random_uuid(), '50000000-0000-0000-0000-000000000021', '2017-03-01', 'hire',
   '40000000-0000-0000-0000-000000000017', '30000000-0000-0000-0000-000000000011', '20000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000001',
   90000.00, 'active',
   'Initial hire', 'Accountant', '00000000-0000-0000-0000-000000000001'),

  (gen_random_uuid(), '50000000-0000-0000-0000-000000000022', '2023-09-01', 'hire',
   '40000000-0000-0000-0000-000000000018', '30000000-0000-0000-0000-000000000013', '20000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000001',
   70000.00, 'active',
   'Initial hire', 'IT Support Specialist', '00000000-0000-0000-0000-000000000001'),

  (gen_random_uuid(), '50000000-0000-0000-0000-000000000023', '2024-01-15', 'hire',
   '40000000-0000-0000-0000-000000000019', '30000000-0000-0000-0000-000000000014', '20000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000005',
   38000.00, 'active',
   'Initial hire', 'Administrative Assistant', '00000000-0000-0000-0000-000000000001'),

  (gen_random_uuid(), '50000000-0000-0000-0000-000000000024', '2019-10-01', 'hire',
   '40000000-0000-0000-0000-000000000020', '30000000-0000-0000-0000-000000000015', '20000000-0000-0000-0000-000000000005', '50000000-0000-0000-0000-000000000002',
   48000.00, 'active',
   'Initial hire', 'Feed Mill Operator', '00000000-0000-0000-0000-000000000001'),

  (gen_random_uuid(), '50000000-0000-0000-0000-000000000025', '2024-06-01', 'hire',
   '40000000-0000-0000-0000-000000000021', '30000000-0000-0000-0000-000000000015', '20000000-0000-0000-0000-000000000005', '50000000-0000-0000-0000-000000000002',
   120000.00, 'active',
   'Initial hire', 'Nutritionist — contract from Guyana', '00000000-0000-0000-0000-000000000001');

-- Termination history records
INSERT INTO hr_employment_history (
  id, employee_id, effective_date, change_type,
  previous_employment_status, new_employment_status,
  previous_job_title_id, previous_department_id, previous_location_id,
  reason, notes, org_id
) VALUES
  (gen_random_uuid(), '50000000-0000-0000-0000-000000000013', '2025-08-30', 'termination',
   'active', 'terminated',
   '40000000-0000-0000-0000-000000000008', '30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000003',
   'Voluntary resignation', 'Employee relocated off-island', '00000000-0000-0000-0000-000000000001'),

  (gen_random_uuid(), '50000000-0000-0000-0000-000000000024', '2025-11-15', 'termination',
   'active', 'terminated',
   '40000000-0000-0000-0000-000000000020', '30000000-0000-0000-0000-000000000015', '20000000-0000-0000-0000-000000000005',
   'End of probation — performance', 'Did not meet performance standards during extended probation period', '00000000-0000-0000-0000-000000000001');

-- Status change records for on_leave employees
INSERT INTO hr_employment_history (
  id, employee_id, effective_date, change_type,
  previous_employment_status, new_employment_status,
  reason, notes, org_id
) VALUES
  (gen_random_uuid(), '50000000-0000-0000-0000-000000000010', '2025-12-01', 'status_change',
   'active', 'on_leave',
   'Maternity leave', '12-week maternity leave per Barbados Maternity Leave Act', '00000000-0000-0000-0000-000000000001'),

  (gen_random_uuid(), '50000000-0000-0000-0000-000000000020', '2026-01-10', 'status_change',
   'active', 'on_leave',
   'Medical leave', 'Approved medical leave — expected return March 2026', '00000000-0000-0000-0000-000000000001');

-- ============================================================
-- Time Off Policies (Barbados defaults)
-- ============================================================
INSERT INTO hr_time_off_policies (
  id, org_id, name, code, description, policy_type,
  accrual_type, accrual_amount, accrual_unit, accrual_start_date,
  max_balance, max_carryover, carryover_expiry_months, min_increment,
  waiting_period_days, requires_approval, requires_documentation, min_notice_days, max_consecutive_days,
  is_paid, pay_percentage, is_statutory, statutory_minimum,
  color_hex, display_order, is_active
) VALUES
  -- Vacation: 15 working days (3 weeks) — Barbados Employment Rights Act
  ('70000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001',
   'Annual Vacation', 'VACATION', 'Statutory annual vacation leave per Barbados Employment Rights Act',
   'vacation', 'annual', 15.0000, 'days', 'hire_date',
   30.00, 5.00, 12, 0.5,
   365, true, false, 7, 15,
   true, 100.00, true, 15.00,
   '#3B82F6', 1, true),

  -- Sick Leave: 12 days per year (company policy, not statutory)
  ('70000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001',
   'Sick Leave', 'SICK', 'Paid sick leave — company policy',
   'sick', 'annual', 12.0000, 'days', 'calendar_year',
   12.00, 0.00, NULL, 0.5,
   0, true, true, 0, NULL,
   true, 100.00, false, NULL,
   '#EF4444', 2, true),

  -- Personal Days: 3 days per year
  ('70000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001',
   'Personal Days', 'PERSONAL', 'Paid personal leave for appointments and personal matters',
   'personal', 'annual', 3.0000, 'days', 'calendar_year',
   3.00, 0.00, NULL, 0.5,
   90, true, false, 1, 3,
   true, 100.00, false, NULL,
   '#8B5CF6', 3, true),

  -- Maternity Leave: 12 weeks (Barbados Maternity Leave Act)
  ('70000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000001',
   'Maternity Leave', 'MATERNITY', 'Statutory maternity leave per Barbados Maternity Leave Act',
   'maternity', 'none', 0.0000, 'days', NULL,
   60.00, 0.00, NULL, 1.0,
   365, true, true, 14, 60,
   true, 100.00, true, 60.00,
   '#EC4899', 4, true),

  -- Paternity Leave: 1 week (company policy)
  ('70000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000001',
   'Paternity Leave', 'PATERNITY', 'Paid paternity leave — company policy',
   'paternity', 'none', 0.0000, 'days', NULL,
   5.00, 0.00, NULL, 1.0,
   180, true, true, 7, 5,
   true, 100.00, false, NULL,
   '#06B6D4', 5, true),

  -- Bereavement Leave: 3 days
  ('70000000-0000-0000-0000-000000000006', '00000000-0000-0000-0000-000000000001',
   'Bereavement Leave', 'BEREAVEMENT', 'Paid leave for the death of an immediate family member',
   'bereavement', 'none', 0.0000, 'days', NULL,
   3.00, 0.00, NULL, 1.0,
   0, true, true, 0, 5,
   true, 100.00, false, NULL,
   '#6B7280', 6, true),

  -- Unpaid Leave
  ('70000000-0000-0000-0000-000000000007', '00000000-0000-0000-0000-000000000001',
   'Unpaid Leave', 'UNPAID', 'Unpaid leave of absence',
   'unpaid', 'none', 0.0000, 'days', NULL,
   NULL, 0.00, NULL, 1.0,
   90, true, false, 14, NULL,
   false, 0.00, false, NULL,
   '#9CA3AF', 7, true)
ON CONFLICT ON CONSTRAINT hr_time_off_policies_org_id_code_unique DO NOTHING;

-- ============================================================
-- Public Holidays — Barbados 2025, 2026, 2027
-- ============================================================
INSERT INTO hr_public_holidays (id, org_id, name, date, year, is_observed, observed_date, country, is_mandatory) VALUES
  -- 2025
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'New Year''s Day', '2025-01-01', 2025, true, NULL, 'Barbados', true),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'Errol Barrow Day', '2025-01-21', 2025, true, NULL, 'Barbados', true),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'Good Friday', '2025-04-18', 2025, true, NULL, 'Barbados', true),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'Easter Monday', '2025-04-21', 2025, true, NULL, 'Barbados', true),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'National Heroes Day', '2025-04-28', 2025, true, NULL, 'Barbados', true),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'Labour Day', '2025-05-01', 2025, true, NULL, 'Barbados', true),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'Whit Monday', '2025-06-09', 2025, true, NULL, 'Barbados', true),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'Emancipation Day', '2025-08-01', 2025, true, NULL, 'Barbados', true),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'Kadooment Day', '2025-08-04', 2025, true, NULL, 'Barbados', true),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'Independence Day', '2025-11-30', 2025, true, '2025-12-01', 'Barbados', true),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'Christmas Day', '2025-12-25', 2025, true, NULL, 'Barbados', true),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'Boxing Day', '2025-12-26', 2025, true, NULL, 'Barbados', true),

  -- 2026
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'New Year''s Day', '2026-01-01', 2026, true, NULL, 'Barbados', true),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'Errol Barrow Day', '2026-01-21', 2026, true, NULL, 'Barbados', true),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'Good Friday', '2026-04-03', 2026, true, NULL, 'Barbados', true),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'Easter Monday', '2026-04-06', 2026, true, NULL, 'Barbados', true),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'National Heroes Day', '2026-04-28', 2026, true, NULL, 'Barbados', true),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'Labour Day', '2026-05-01', 2026, true, NULL, 'Barbados', true),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'Whit Monday', '2026-05-25', 2026, true, NULL, 'Barbados', true),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'Emancipation Day', '2026-08-01', 2026, true, NULL, 'Barbados', true),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'Kadooment Day', '2026-08-03', 2026, true, NULL, 'Barbados', true),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'Independence Day', '2026-11-30', 2026, true, NULL, 'Barbados', true),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'Christmas Day', '2026-12-25', 2026, true, NULL, 'Barbados', true),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'Boxing Day', '2026-12-26', 2026, true, NULL, 'Barbados', true),

  -- 2027
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'New Year''s Day', '2027-01-01', 2027, true, NULL, 'Barbados', true),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'Errol Barrow Day', '2027-01-21', 2027, true, NULL, 'Barbados', true),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'Good Friday', '2027-03-26', 2027, true, NULL, 'Barbados', true),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'Easter Monday', '2027-03-29', 2027, true, NULL, 'Barbados', true),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'National Heroes Day', '2027-04-28', 2027, true, NULL, 'Barbados', true),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'Labour Day', '2027-05-01', 2027, true, NULL, 'Barbados', true),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'Whit Monday', '2027-05-17', 2027, true, NULL, 'Barbados', true),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'Emancipation Day', '2027-08-01', 2027, true, '2027-08-02', 'Barbados', true),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'Kadooment Day', '2027-08-02', 2027, true, NULL, 'Barbados', true),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'Independence Day', '2027-11-30', 2027, true, NULL, 'Barbados', true),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'Christmas Day', '2027-12-25', 2027, true, NULL, 'Barbados', true),
  (gen_random_uuid(), '00000000-0000-0000-0000-000000000001', 'Boxing Day', '2027-12-26', 2027, true, '2027-12-27', 'Barbados', true)
ON CONFLICT ON CONSTRAINT hr_public_holidays_org_name_year_unique DO NOTHING;

-- ============================================================
-- Time Off Balances for 2026 (active employees)
-- ============================================================
-- Give all active employees vacation, sick, and personal balances for 2026
INSERT INTO hr_time_off_balances (id, org_id, employee_id, policy_id, balance_year, opening_balance, accrued, used, pending, adjustment, carryover_from_previous, carryover_expired)
SELECT
  gen_random_uuid(),
  '00000000-0000-0000-0000-000000000001',
  e.id,
  '70000000-0000-0000-0000-000000000001', -- Vacation
  2026,
  0, 15.00, -- Full annual accrual
  CASE
    WHEN e.employee_number IN ('CKM-0001','CKM-0002','CKM-0003') THEN 3.00  -- Managers took 3 days
    WHEN e.employee_number IN ('CKM-0009','CKM-0012') THEN 1.00             -- Workers took 1 day
    ELSE 0
  END,
  0, 0,
  CASE WHEN e.hire_date < '2025-01-01' THEN 2.00 ELSE 0 END, -- Carryover from 2025
  0
FROM hr_employees e
WHERE e.org_id = '00000000-0000-0000-0000-000000000001'
  AND e.employment_status IN ('active', 'on_leave')
  AND e.deleted_at IS NULL
ON CONFLICT ON CONSTRAINT hr_time_off_balances_employee_policy_year_unique DO NOTHING;

INSERT INTO hr_time_off_balances (id, org_id, employee_id, policy_id, balance_year, opening_balance, accrued, used, pending, adjustment, carryover_from_previous, carryover_expired)
SELECT
  gen_random_uuid(),
  '00000000-0000-0000-0000-000000000001',
  e.id,
  '70000000-0000-0000-0000-000000000002', -- Sick
  2026,
  0, 12.00, 0, 0, 0, 0, 0
FROM hr_employees e
WHERE e.org_id = '00000000-0000-0000-0000-000000000001'
  AND e.employment_status IN ('active', 'on_leave')
  AND e.deleted_at IS NULL
ON CONFLICT ON CONSTRAINT hr_time_off_balances_employee_policy_year_unique DO NOTHING;

INSERT INTO hr_time_off_balances (id, org_id, employee_id, policy_id, balance_year, opening_balance, accrued, used, pending, adjustment, carryover_from_previous, carryover_expired)
SELECT
  gen_random_uuid(),
  '00000000-0000-0000-0000-000000000001',
  e.id,
  '70000000-0000-0000-0000-000000000003', -- Personal
  2026,
  0, 3.00, 0, 0, 0, 0, 0
FROM hr_employees e
WHERE e.org_id = '00000000-0000-0000-0000-000000000001'
  AND e.employment_status IN ('active', 'on_leave')
  AND e.deleted_at IS NULL
  AND (e.hire_date < '2025-10-01') -- 90-day waiting period
ON CONFLICT ON CONSTRAINT hr_time_off_balances_employee_policy_year_unique DO NOTHING;

-- ============================================================================
-- ONBOARDING TEMPLATES
-- ============================================================================

-- Template 1: General New Hire (default)
INSERT INTO hr_onboarding_templates (id, name, code, description, department_id, employment_type, estimated_duration_days, is_default, is_active, org_id, created_at, updated_at)
VALUES (
  '60000000-0000-0000-0000-000000000001',
  'General New Hire Onboarding',
  'GENERAL',
  'Standard onboarding process for all new employees at Chickmont Foods Ltd. Covers essential paperwork, introductions, and initial training.',
  NULL,
  NULL,
  30,
  true,
  true,
  '00000000-0000-0000-0000-000000000001',
  NOW(), NOW()
)
ON CONFLICT ON CONSTRAINT hr_onboarding_templates_org_id_code_unique DO NOTHING;

-- Template 2: IT Department
INSERT INTO hr_onboarding_templates (id, name, code, description, department_id, employment_type, estimated_duration_days, is_default, is_active, org_id, created_at, updated_at)
VALUES (
  '60000000-0000-0000-0000-000000000002',
  'IT Department Onboarding',
  'IT-ONBOARD',
  'Specialized onboarding for IT department hires including development environment setup, security protocols, and technical orientation.',
  '30000000-0000-0000-0000-000000000013',
  NULL,
  30,
  false,
  true,
  '00000000-0000-0000-0000-000000000001',
  NOW(), NOW()
)
ON CONFLICT ON CONSTRAINT hr_onboarding_templates_org_id_code_unique DO NOTHING;

-- Template 3: Management
INSERT INTO hr_onboarding_templates (id, name, code, description, department_id, employment_type, estimated_duration_days, is_default, is_active, org_id, created_at, updated_at)
VALUES (
  '60000000-0000-0000-0000-000000000003',
  'Management Onboarding',
  'MGMT-ONBOARD',
  'Extended onboarding for managers and supervisors covering leadership orientation, budget processes, and strategic planning.',
  NULL,
  NULL,
  45,
  false,
  true,
  '00000000-0000-0000-0000-000000000001',
  NOW(), NOW()
)
ON CONFLICT ON CONSTRAINT hr_onboarding_templates_org_id_code_unique DO NOTHING;

-- Template 4: Production Floor
INSERT INTO hr_onboarding_templates (id, name, code, description, department_id, employment_type, estimated_duration_days, is_default, is_active, org_id, created_at, updated_at)
VALUES (
  '60000000-0000-0000-0000-000000000004',
  'Production Floor Onboarding',
  'PROD-ONBOARD',
  'Safety-focused onboarding for production and processing staff including HACCP/SQF training, PPE, and food safety certification.',
  '30000000-0000-0000-0000-000000000004',
  NULL,
  21,
  false,
  true,
  '00000000-0000-0000-0000-000000000001',
  NOW(), NOW()
)
ON CONFLICT ON CONSTRAINT hr_onboarding_templates_org_id_code_unique DO NOTHING;

-- Template 5: Office/Admin
INSERT INTO hr_onboarding_templates (id, name, code, description, department_id, employment_type, estimated_duration_days, is_default, is_active, org_id, created_at, updated_at)
VALUES (
  '60000000-0000-0000-0000-000000000005',
  'Office & Administration Onboarding',
  'OFFICE-ONBOARD',
  'Onboarding for office and administrative staff covering workspace setup, office systems, and administrative procedures.',
  '30000000-0000-0000-0000-000000000014',
  NULL,
  30,
  false,
  true,
  '00000000-0000-0000-0000-000000000001',
  NOW(), NOW()
)
ON CONFLICT ON CONSTRAINT hr_onboarding_templates_org_id_code_unique DO NOTHING;

-- ============================================================================
-- ONBOARDING TASK TEMPLATES
-- ============================================================================

-- --------------------------------------------------------------------------
-- Template 1: General New Hire (10 tasks)
-- --------------------------------------------------------------------------
INSERT INTO hr_onboarding_task_templates (id, template_id, title, description, phase, category, assignment_type, assigned_to_user_id, sort_order, due_days_after_start, is_mandatory, requires_document_upload, org_id, created_at, updated_at)
VALUES
  -- pre_boarding
  ('61000000-0000-0000-0000-000000000101', '60000000-0000-0000-0000-000000000001',
   'Send welcome email with first-day instructions',
   'Send the new hire a welcome email including start date, time, location, dress code, parking information, and what to bring on day one.',
   'pre_boarding', 'introduction', 'hr_contact', NULL, 0, -3, true, false,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('61000000-0000-0000-0000-000000000102', '60000000-0000-0000-0000-000000000001',
   'Prepare NIS and PAYE tax forms',
   'Prepare National Insurance Scheme (NIS) registration and PAYE tax deduction forms for the new employee to complete on day one.',
   'pre_boarding', 'paperwork', 'hr_contact', NULL, 1, -2, true, true,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  -- day_one
  ('61000000-0000-0000-0000-000000000103', '60000000-0000-0000-0000-000000000001',
   'Complete NIS and PAYE tax forms',
   'Employee completes National Insurance Scheme registration and PAYE tax deduction authorization forms.',
   'day_one', 'paperwork', 'employee', NULL, 2, 0, true, true,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('61000000-0000-0000-0000-000000000104', '60000000-0000-0000-0000-000000000001',
   'Issue employee ID badge',
   'Take photo and issue employee ID badge with building access credentials.',
   'day_one', 'equipment', 'hr_contact', NULL, 3, 0, true, false,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('61000000-0000-0000-0000-000000000105', '60000000-0000-0000-0000-000000000001',
   'Office tour and facility orientation',
   'Conduct a tour of the office including restrooms, break room, emergency exits, fire extinguishers, and first aid stations.',
   'day_one', 'introduction', 'buddy', NULL, 4, 0, false, false,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  -- first_week
  ('61000000-0000-0000-0000-000000000106', '60000000-0000-0000-0000-000000000001',
   'Review employee handbook and company policies',
   'Read and acknowledge the Chickmont Foods employee handbook covering company policies, code of conduct, and benefits.',
   'first_week', 'compliance', 'employee', NULL, 5, 3, true, true,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('61000000-0000-0000-0000-000000000107', '60000000-0000-0000-0000-000000000001',
   'Set up system accounts (email, HR portal)',
   'Create employee accounts for email, HR self-service portal, and any department-specific systems.',
   'first_week', 'system_access', 'hr_contact', NULL, 6, 1, true, false,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('61000000-0000-0000-0000-000000000108', '60000000-0000-0000-0000-000000000001',
   'Meet team members and key contacts',
   'Introduce the new hire to their immediate team, department head, and key cross-functional contacts.',
   'first_week', 'introduction', 'manager', NULL, 7, 2, false, false,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  -- first_month
  ('61000000-0000-0000-0000-000000000109', '60000000-0000-0000-0000-000000000001',
   'Complete workplace safety training',
   'Complete mandatory workplace safety training including fire safety, evacuation procedures, and incident reporting.',
   'first_month', 'training', 'employee', NULL, 8, 14, true, true,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('61000000-0000-0000-0000-000000000110', '60000000-0000-0000-0000-000000000001',
   'First check-in and performance expectations review',
   'Manager conducts 30-day check-in to review performance expectations, answer questions, and set initial goals.',
   'first_month', 'other', 'manager', NULL, 9, 30, true, false,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW());

-- --------------------------------------------------------------------------
-- Template 2: IT Department (10 tasks)
-- --------------------------------------------------------------------------
INSERT INTO hr_onboarding_task_templates (id, template_id, title, description, phase, category, assignment_type, assigned_to_user_id, sort_order, due_days_after_start, is_mandatory, requires_document_upload, org_id, created_at, updated_at)
VALUES
  -- pre_boarding
  ('61000000-0000-0000-0000-000000000201', '60000000-0000-0000-0000-000000000002',
   'Provision laptop and development workstation',
   'Order and configure laptop with required OS, RAM, and storage. Set up development workstation with monitors and peripherals.',
   'pre_boarding', 'equipment', 'manager', NULL, 0, -3, true, false,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('61000000-0000-0000-0000-000000000202', '60000000-0000-0000-0000-000000000002',
   'Create GitHub/GitLab accounts and repository access',
   'Set up version control accounts, add to appropriate teams, and grant repository access based on role.',
   'pre_boarding', 'system_access', 'manager', NULL, 1, -1, true, false,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  -- day_one
  ('61000000-0000-0000-0000-000000000203', '60000000-0000-0000-0000-000000000002',
   'Set up development environment',
   'Install and configure IDE, package managers, Docker, databases, and other development tools per the team standard setup guide.',
   'day_one', 'equipment', 'employee', NULL, 2, 0, true, false,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('61000000-0000-0000-0000-000000000204', '60000000-0000-0000-0000-000000000002',
   'Configure VPN and remote access',
   'Install VPN client, configure credentials, and verify remote access to internal systems and development servers.',
   'day_one', 'system_access', 'hr_contact', NULL, 3, 0, true, false,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  -- first_week
  ('61000000-0000-0000-0000-000000000205', '60000000-0000-0000-0000-000000000002',
   'Review IT security protocols and acceptable use policy',
   'Complete IT security training covering password policies, data classification, acceptable use, and incident reporting procedures.',
   'first_week', 'compliance', 'employee', NULL, 4, 2, true, true,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('61000000-0000-0000-0000-000000000206', '60000000-0000-0000-0000-000000000002',
   'Architecture overview and codebase walkthrough',
   'Senior developer walks through the system architecture, key repositories, deployment pipeline, and coding standards.',
   'first_week', 'training', 'manager', NULL, 5, 3, true, false,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('61000000-0000-0000-0000-000000000207', '60000000-0000-0000-0000-000000000002',
   'Pair programming session on a starter task',
   'Complete a guided pair programming session on a small starter ticket to get familiar with the codebase and workflow.',
   'first_week', 'training', 'buddy', NULL, 6, 5, false, false,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('61000000-0000-0000-0000-000000000208', '60000000-0000-0000-0000-000000000002',
   'Code review process training',
   'Learn the team code review standards, PR conventions, branching strategy, and how to use review tools effectively.',
   'first_week', 'training', 'buddy', NULL, 7, 5, true, false,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  -- first_month
  ('61000000-0000-0000-0000-000000000209', '60000000-0000-0000-0000-000000000002',
   'Review IT policies and change management procedures',
   'Review IT department policies including change management, on-call rotation, SLA requirements, and escalation paths.',
   'first_month', 'compliance', 'employee', NULL, 8, 14, true, true,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('61000000-0000-0000-0000-000000000210', '60000000-0000-0000-0000-000000000002',
   'Complete first independent code review',
   'Submit a pull request and receive a full code review. Address feedback and get approval from a senior team member.',
   'first_month', 'training', 'manager', NULL, 9, 21, false, false,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW());

-- --------------------------------------------------------------------------
-- Template 3: Management (11 tasks)
-- --------------------------------------------------------------------------
INSERT INTO hr_onboarding_task_templates (id, template_id, title, description, phase, category, assignment_type, assigned_to_user_id, sort_order, due_days_after_start, is_mandatory, requires_document_upload, org_id, created_at, updated_at)
VALUES
  -- pre_boarding
  ('61000000-0000-0000-0000-000000000301', '60000000-0000-0000-0000-000000000003',
   'Prepare team roster and org chart briefing',
   'HR prepares a current team roster, reporting structure, and org chart for the incoming manager to review before day one.',
   'pre_boarding', 'paperwork', 'hr_contact', NULL, 0, -2, true, false,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  -- day_one
  ('61000000-0000-0000-0000-000000000302', '60000000-0000-0000-0000-000000000003',
   'Leadership orientation with executive team',
   'Attend leadership orientation session with senior executives covering company vision, strategic priorities, and culture expectations.',
   'day_one', 'introduction', 'hr_contact', NULL, 1, 0, true, false,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('61000000-0000-0000-0000-000000000303', '60000000-0000-0000-0000-000000000003',
   'Review team roster and direct reports',
   'Review the team roster, understand each team member role, current projects, and any ongoing performance matters.',
   'day_one', 'paperwork', 'employee', NULL, 2, 0, true, false,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('61000000-0000-0000-0000-000000000304', '60000000-0000-0000-0000-000000000003',
   'Reporting structure and escalation paths overview',
   'Review reporting lines, escalation procedures, and decision-making authority within the department and across the organization.',
   'day_one', 'introduction', 'manager', NULL, 3, 0, true, false,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  -- first_week
  ('61000000-0000-0000-0000-000000000305', '60000000-0000-0000-0000-000000000003',
   'HR policies and employment law briefing',
   'Detailed briefing on HR policies, Barbados employment law essentials, disciplinary procedures, and leave management.',
   'first_week', 'compliance', 'hr_contact', NULL, 4, 3, true, true,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('61000000-0000-0000-0000-000000000306', '60000000-0000-0000-0000-000000000003',
   'Budget review and financial processes',
   'Review department budget, approval thresholds, procurement process, and financial reporting requirements.',
   'first_week', 'training', 'manager', NULL, 5, 5, true, false,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('61000000-0000-0000-0000-000000000307', '60000000-0000-0000-0000-000000000003',
   'Strategic plan review',
   'Review the company strategic plan, department objectives, and current quarter KPIs and targets.',
   'first_week', 'training', 'employee', NULL, 6, 5, true, false,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  -- first_month
  ('61000000-0000-0000-0000-000000000308', '60000000-0000-0000-0000-000000000003',
   'Attend first leadership team meeting',
   'Participate in the regular leadership team meeting, present a brief introduction, and learn ongoing cross-departmental initiatives.',
   'first_month', 'introduction', 'employee', NULL, 7, 14, true, false,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('61000000-0000-0000-0000-000000000309', '60000000-0000-0000-0000-000000000003',
   'Enroll in management training program',
   'Register for the Chickmont Foods management development program covering performance management, coaching, and team leadership.',
   'first_month', 'training', 'hr_contact', NULL, 8, 21, true, false,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('61000000-0000-0000-0000-000000000310', '60000000-0000-0000-0000-000000000003',
   'Conduct one-on-ones with each direct report',
   'Schedule and complete initial one-on-one meetings with each direct report to understand their role, goals, and concerns.',
   'first_month', 'introduction', 'employee', NULL, 9, 14, true, false,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  -- ongoing
  ('61000000-0000-0000-0000-000000000311', '60000000-0000-0000-0000-000000000003',
   'Complete 90-day leadership assessment',
   'Submit a self-assessment and receive feedback from direct reports and peers as part of the 90-day leadership evaluation.',
   'ongoing', 'other', 'manager', NULL, 10, NULL, false, true,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW());

-- --------------------------------------------------------------------------
-- Template 4: Production Floor (12 tasks)
-- --------------------------------------------------------------------------
INSERT INTO hr_onboarding_task_templates (id, template_id, title, description, phase, category, assignment_type, assigned_to_user_id, sort_order, due_days_after_start, is_mandatory, requires_document_upload, org_id, created_at, updated_at)
VALUES
  -- pre_boarding
  ('61000000-0000-0000-0000-000000000401', '60000000-0000-0000-0000-000000000004',
   'Order PPE (personal protective equipment)',
   'Order required PPE including hard hat, safety boots, hairnet, gloves, ear protection, and high-visibility vest in the correct sizes.',
   'pre_boarding', 'equipment', 'hr_contact', NULL, 0, -3, true, false,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('61000000-0000-0000-0000-000000000402', '60000000-0000-0000-0000-000000000004',
   'Schedule food safety medical clearance',
   'Arrange pre-employment medical examination and food handler health clearance as required by Barbados food safety regulations.',
   'pre_boarding', 'compliance', 'hr_contact', NULL, 1, -2, true, true,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  -- day_one
  ('61000000-0000-0000-0000-000000000403', '60000000-0000-0000-0000-000000000004',
   'PPE issuance and fitting',
   'Issue all required PPE, verify proper fit, and document issuance in the equipment log. Train on proper PPE use and maintenance.',
   'day_one', 'equipment', 'manager', NULL, 2, 0, true, true,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('61000000-0000-0000-0000-000000000404', '60000000-0000-0000-0000-000000000004',
   'Safety orientation and emergency procedures',
   'Complete mandatory safety orientation covering emergency exits, assembly points, alarm signals, first aid stations, and incident reporting.',
   'day_one', 'compliance', 'manager', NULL, 3, 0, true, false,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('61000000-0000-0000-0000-000000000405', '60000000-0000-0000-0000-000000000004',
   'Production line walkthrough',
   'Guided tour of the entire production facility covering each processing stage, hygiene zones, restricted areas, and waste disposal.',
   'day_one', 'introduction', 'buddy', NULL, 4, 0, true, false,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  -- first_week
  ('61000000-0000-0000-0000-000000000406', '60000000-0000-0000-0000-000000000004',
   'HACCP and SQF awareness training',
   'Complete HACCP (Hazard Analysis Critical Control Points) and SQF (Safe Quality Food) awareness training modules.',
   'first_week', 'training', 'employee', NULL, 5, 3, true, true,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('61000000-0000-0000-0000-000000000407', '60000000-0000-0000-0000-000000000004',
   'Equipment operation training',
   'Hands-on training on assigned production equipment including startup/shutdown procedures, basic troubleshooting, and lockout/tagout.',
   'first_week', 'training', 'manager', NULL, 6, 5, true, false,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('61000000-0000-0000-0000-000000000408', '60000000-0000-0000-0000-000000000004',
   'Quality standards and inspection procedures review',
   'Learn product quality standards, inspection checkpoints, defect identification, and non-conformance reporting procedures.',
   'first_week', 'training', 'buddy', NULL, 7, 5, true, false,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('61000000-0000-0000-0000-000000000409', '60000000-0000-0000-0000-000000000004',
   'Review shift schedule and attendance policy',
   'Review assigned shift schedule, break times, overtime policy, shift swap procedures, and attendance requirements.',
   'first_week', 'paperwork', 'manager', NULL, 8, 2, true, false,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  -- first_month
  ('61000000-0000-0000-0000-000000000410', '60000000-0000-0000-0000-000000000004',
   'Complete food safety certification',
   'Pass the food safety certification exam covering personal hygiene, cross-contamination prevention, temperature control, and allergen management.',
   'first_month', 'compliance', 'employee', NULL, 9, 14, true, true,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('61000000-0000-0000-0000-000000000411', '60000000-0000-0000-0000-000000000004',
   'Emergency drill participation',
   'Participate in a fire drill or emergency evacuation exercise and demonstrate knowledge of assembly point and procedures.',
   'first_month', 'compliance', 'employee', NULL, 10, 21, true, false,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  -- ongoing
  ('61000000-0000-0000-0000-000000000412', '60000000-0000-0000-0000-000000000004',
   'Competency sign-off by production supervisor',
   'Production supervisor verifies the employee can independently perform all assigned tasks safely and to quality standards.',
   'ongoing', 'other', 'manager', NULL, 11, NULL, true, true,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW());

-- --------------------------------------------------------------------------
-- Template 5: Office/Admin (10 tasks)
-- --------------------------------------------------------------------------
INSERT INTO hr_onboarding_task_templates (id, template_id, title, description, phase, category, assignment_type, assigned_to_user_id, sort_order, due_days_after_start, is_mandatory, requires_document_upload, org_id, created_at, updated_at)
VALUES
  -- pre_boarding
  ('61000000-0000-0000-0000-000000000501', '60000000-0000-0000-0000-000000000005',
   'Prepare desk and workspace',
   'Set up the assigned desk with computer, monitor, keyboard, mouse, phone, and basic office supplies before the new hire arrives.',
   'pre_boarding', 'equipment', 'manager', NULL, 0, -3, true, false,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('61000000-0000-0000-0000-000000000502', '60000000-0000-0000-0000-000000000005',
   'Set up building access card and parking assignment',
   'Program building access card for office areas and assign a parking space. Prepare welcome packet with access instructions.',
   'pre_boarding', 'equipment', 'hr_contact', NULL, 1, -2, true, false,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  -- day_one
  ('61000000-0000-0000-0000-000000000503', '60000000-0000-0000-0000-000000000005',
   'Issue building access and parking credentials',
   'Hand over building access card, parking pass, and office keys. Walk through access procedures and after-hours protocols.',
   'day_one', 'equipment', 'hr_contact', NULL, 2, 0, true, false,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('61000000-0000-0000-0000-000000000504', '60000000-0000-0000-0000-000000000005',
   'Office supplies and stationery setup',
   'Collect required office supplies from the supply room. Set up desk organizer, filing system, and any specialty supplies needed.',
   'day_one', 'equipment', 'buddy', NULL, 3, 0, false, false,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  -- first_week
  ('61000000-0000-0000-0000-000000000505', '60000000-0000-0000-0000-000000000005',
   'Phone system training',
   'Learn the office phone system including voicemail setup, call transfer, conference calling, and directory lookup.',
   'first_week', 'training', 'buddy', NULL, 4, 2, true, false,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('61000000-0000-0000-0000-000000000506', '60000000-0000-0000-0000-000000000005',
   'Printer and scanner setup',
   'Configure network printers, scanner access, and learn print management system including color printing authorization.',
   'first_week', 'system_access', 'buddy', NULL, 5, 3, false, false,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('61000000-0000-0000-0000-000000000507', '60000000-0000-0000-0000-000000000005',
   'Meeting room booking system training',
   'Learn how to use the meeting room reservation system including booking, modifying, and cancelling room reservations.',
   'first_week', 'training', 'buddy', NULL, 6, 3, false, false,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('61000000-0000-0000-0000-000000000508', '60000000-0000-0000-0000-000000000005',
   'Review office policies and procedures',
   'Review office policies including kitchen etiquette, clean desk policy, visitor management, mail handling, and dress code.',
   'first_week', 'compliance', 'employee', NULL, 7, 5, true, true,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  -- first_month
  ('61000000-0000-0000-0000-000000000509', '60000000-0000-0000-0000-000000000005',
   'Administrative systems training',
   'Complete training on administrative systems including document management, expense reporting, and purchase request workflows.',
   'first_month', 'training', 'manager', NULL, 8, 14, true, false,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('61000000-0000-0000-0000-000000000510', '60000000-0000-0000-0000-000000000005',
   'Office emergency procedures and first aid overview',
   'Review office-specific emergency procedures, locate first aid supplies, and learn the office warden and floor marshal assignments.',
   'first_month', 'compliance', 'employee', NULL, 9, 21, true, false,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW());

-- ============================================================
-- Stage 5: Self-Service Portal — Seed Data
-- ============================================================

-- ============================================================
-- Announcements
-- ============================================================
INSERT INTO hr_announcements (
  id, title, content, target_audience, priority, is_pinned, show_on_dashboard,
  publish_at, expires_at, status, requires_acknowledgment, org_id, created_at, updated_at
) VALUES
  -- 1. Welcome / company info (pinned)
  ('70000000-0000-0000-0000-000000000001',
   'Welcome to the Chickmont Foods Employee Portal',
   E'Welcome to our new Employee Self-Service Portal! This portal gives you access to:\n\n- **Your Profile** — View and update personal details\n- **Time Off** — Request leave and check balances\n- **Company Directory** — Find colleagues across all locations\n- **Company Resources** — Policies, forms, and helpful links\n- **Announcements** — Stay up to date with company news\n\nIf you need help getting started, contact HR at hr@chickmontfoods.com or ext. 8100.',
   'all', 'normal', true, true,
   '2026-01-06 08:00:00+00', NULL,
   'published', false,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  -- 2. Policy update (requires acknowledgment)
  ('70000000-0000-0000-0000-000000000002',
   'Updated Leave Policy — Effective 1 February 2026',
   E'Please review the updated company leave policy. Key changes:\n\n1. **Personal leave** increased from 3 to 4 days per year for employees with 2+ years of service.\n2. **Bereavement leave** now covers extended family members (aunts, uncles, cousins) for 1 day.\n3. **Half-day requests** can now be submitted for all leave types.\n\nThe full updated policy is available in Company Resources. All employees must acknowledge they have read this update.',
   'all', 'high', false, true,
   '2026-01-20 08:00:00+00', '2026-03-31 23:59:59+00',
   'published', true,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  -- 3. Holiday schedule
  ('70000000-0000-0000-0000-000000000003',
   '2026 Public Holiday Schedule — Barbados',
   E'The following public holidays will be observed by Chickmont Foods in 2026:\n\n| Date | Holiday |\n|------|--------|\n| 1 Jan | New Year''s Day |\n| 21 Jan | Errol Barrow Day |\n| 3 Apr | Good Friday |\n| 6 Apr | Easter Monday |\n| 28 Apr | National Heroes Day |\n| 1 May | May Day |\n| 1 Jun | Whit Monday |\n| 1 Aug | Emancipation Day |\n| 3 Aug | Kadooment Day |\n| 30 Nov | Independence Day |\n| 25 Dec | Christmas Day |\n| 26 Dec | Boxing Day |\n\nWhen a holiday falls on a Sunday, the following Monday will be observed. Processing plant shift schedules for holiday periods will be posted separately by department managers.',
   'all', 'normal', false, true,
   '2026-01-02 08:00:00+00', '2026-12-31 23:59:59+00',
   'published', false,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  -- 4. Benefits enrollment
  ('70000000-0000-0000-0000-000000000004',
   'Open Benefits Enrollment — February 2026',
   E'Open enrollment for the 2026-2027 benefits year begins **3 February** and closes **28 February**.\n\n**What you need to do:**\n1. Review your current benefit selections in the HR portal\n2. Update dependents if there have been any life changes\n3. Select or change your health plan tier (Individual, Individual + Spouse, Family)\n4. Confirm your NIS contributions are correct\n\n**New this year:**\n- Vision care add-on now available\n- Increased employer contribution to group health from 60% to 65%\n\nContact Keisha Holder in HR (ext. 8102) with questions.',
   'all', 'high', false, true,
   '2026-02-01 08:00:00+00', '2026-02-28 23:59:59+00',
   'published', true,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  -- 5. IT maintenance notice (draft)
  ('70000000-0000-0000-0000-000000000005',
   'Scheduled System Maintenance — 15 February',
   E'The IT department will perform scheduled maintenance on the following systems:\n\n- **Employee Portal** — unavailable Saturday 15 Feb, 10pm–2am\n- **Email** — brief interruption expected around 11pm\n- **VPN** — no impact expected\n\nPlease save any pending work before 10pm on Saturday. Contact IT at ext. 8200 or it@chickmontfoods.com if you experience issues after maintenance.',
   'all', 'normal', false, true,
   '2026-02-14 08:00:00+00', '2026-02-16 23:59:59+00',
   'draft', false,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW())
ON CONFLICT DO NOTHING;

-- ============================================================
-- Company Resources
-- ============================================================
INSERT INTO hr_company_resources (
  id, title, description, url, category, icon, visibility, display_order,
  is_featured, is_active, org_id, created_at, updated_at
) VALUES
  ('71000000-0000-0000-0000-000000000001',
   'Employee Handbook',
   'Complete company policies, code of conduct, and workplace guidelines for all Chickmont Foods employees.',
   'https://intranet.chickmontfoods.com/docs/employee-handbook-2026.pdf',
   'policy', 'BookOpen', 'all', 1, true, true,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('71000000-0000-0000-0000-000000000002',
   'Leave & Attendance Policy',
   'Detailed leave entitlements, absence reporting procedures, and attendance expectations per Barbados labour law.',
   'https://intranet.chickmontfoods.com/docs/leave-policy-2026.pdf',
   'policy', 'Calendar', 'all', 2, false, true,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('71000000-0000-0000-0000-000000000003',
   'Health & Safety Manual',
   'Workplace health and safety guidelines, SQF/HACCP procedures, and emergency protocols for all facilities.',
   'https://intranet.chickmontfoods.com/docs/health-safety-manual.pdf',
   'policy', 'ShieldCheck', 'all', 3, false, true,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('71000000-0000-0000-0000-000000000004',
   'Benefits Portal',
   'Access your health insurance, NIS information, and other employee benefits. Manage dependents and claims.',
   'https://benefits.chickmontfoods.com',
   'benefit', 'Heart', 'all', 4, true, true,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('71000000-0000-0000-0000-000000000005',
   'Expense Reimbursement Form',
   'Submit expense claims for travel, meals, and business-related purchases. Attach receipts in BBD.',
   'https://intranet.chickmontfoods.com/forms/expense-reimbursement.pdf',
   'form', 'Receipt', 'all', 5, false, true,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('71000000-0000-0000-0000-000000000006',
   'IT Equipment Request Form',
   'Request new or replacement computer equipment, software licenses, or mobile devices.',
   'https://intranet.chickmontfoods.com/forms/it-equipment-request.pdf',
   'form', 'Monitor', 'all', 6, false, true,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('71000000-0000-0000-0000-000000000007',
   'IT Helpdesk',
   'Submit support tickets for technical issues, password resets, and system access requests.',
   'https://helpdesk.chickmontfoods.com',
   'tool', 'Headset', 'all', 7, true, true,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('71000000-0000-0000-0000-000000000008',
   'Org Chart',
   'View the company organizational structure, reporting lines, and department hierarchy.',
   '/org-chart',
   'tool', 'Network', 'all', 8, false, true,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('71000000-0000-0000-0000-000000000009',
   'Food Safety Training Portal',
   'Mandatory SQF and HACCP training modules for processing and quality staff. Track your certifications.',
   'https://training.chickmontfoods.com/food-safety',
   'training', 'GraduationCap', 'department', 9, false, true,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('71000000-0000-0000-0000-000000000010',
   'HR Department Contact',
   'Reach the HR team for employment enquiries, benefits questions, or workplace concerns. Open 8am–4:30pm Mon–Fri.',
   'mailto:hr@chickmontfoods.com',
   'contact', 'Phone', 'all', 10, false, true,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW())
ON CONFLICT DO NOTHING;

-- ============================================================
-- Directory Privacy Defaults (all 25 seed employees)
-- ============================================================
INSERT INTO hr_directory_privacy (
  id, employee_id, show_personal_email, show_personal_phone, show_mobile_phone,
  show_birthday, show_work_anniversary, org_id, created_at, updated_at
) VALUES
  ('72000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000001', false, false, true, true, true, '00000000-0000-0000-0000-000000000001', NOW(), NOW()),
  ('72000000-0000-0000-0000-000000000002', '50000000-0000-0000-0000-000000000002', false, false, true, true, true, '00000000-0000-0000-0000-000000000001', NOW(), NOW()),
  ('72000000-0000-0000-0000-000000000003', '50000000-0000-0000-0000-000000000003', false, false, true, true, true, '00000000-0000-0000-0000-000000000001', NOW(), NOW()),
  ('72000000-0000-0000-0000-000000000004', '50000000-0000-0000-0000-000000000004', false, false, true, true, true, '00000000-0000-0000-0000-000000000001', NOW(), NOW()),
  ('72000000-0000-0000-0000-000000000005', '50000000-0000-0000-0000-000000000005', false, false, true, true, true, '00000000-0000-0000-0000-000000000001', NOW(), NOW()),
  ('72000000-0000-0000-0000-000000000006', '50000000-0000-0000-0000-000000000006', false, false, true, true, true, '00000000-0000-0000-0000-000000000001', NOW(), NOW()),
  ('72000000-0000-0000-0000-000000000007', '50000000-0000-0000-0000-000000000007', false, false, true, true, true, '00000000-0000-0000-0000-000000000001', NOW(), NOW()),
  ('72000000-0000-0000-0000-000000000008', '50000000-0000-0000-0000-000000000008', false, false, true, true, true, '00000000-0000-0000-0000-000000000001', NOW(), NOW()),
  ('72000000-0000-0000-0000-000000000009', '50000000-0000-0000-0000-000000000009', false, false, true, true, true, '00000000-0000-0000-0000-000000000001', NOW(), NOW()),
  ('72000000-0000-0000-0000-000000000010', '50000000-0000-0000-0000-000000000010', false, false, true, true, true, '00000000-0000-0000-0000-000000000001', NOW(), NOW()),
  ('72000000-0000-0000-0000-000000000011', '50000000-0000-0000-0000-000000000011', false, false, true, true, true, '00000000-0000-0000-0000-000000000001', NOW(), NOW()),
  ('72000000-0000-0000-0000-000000000012', '50000000-0000-0000-0000-000000000012', false, false, true, true, true, '00000000-0000-0000-0000-000000000001', NOW(), NOW()),
  ('72000000-0000-0000-0000-000000000013', '50000000-0000-0000-0000-000000000013', false, false, true, true, true, '00000000-0000-0000-0000-000000000001', NOW(), NOW()),
  ('72000000-0000-0000-0000-000000000014', '50000000-0000-0000-0000-000000000014', false, false, true, true, true, '00000000-0000-0000-0000-000000000001', NOW(), NOW()),
  ('72000000-0000-0000-0000-000000000015', '50000000-0000-0000-0000-000000000015', false, false, true, true, true, '00000000-0000-0000-0000-000000000001', NOW(), NOW()),
  ('72000000-0000-0000-0000-000000000016', '50000000-0000-0000-0000-000000000016', false, false, true, true, true, '00000000-0000-0000-0000-000000000001', NOW(), NOW()),
  ('72000000-0000-0000-0000-000000000017', '50000000-0000-0000-0000-000000000017', false, false, true, true, true, '00000000-0000-0000-0000-000000000001', NOW(), NOW()),
  ('72000000-0000-0000-0000-000000000018', '50000000-0000-0000-0000-000000000018', false, false, true, true, true, '00000000-0000-0000-0000-000000000001', NOW(), NOW()),
  ('72000000-0000-0000-0000-000000000019', '50000000-0000-0000-0000-000000000019', false, false, true, true, true, '00000000-0000-0000-0000-000000000001', NOW(), NOW()),
  ('72000000-0000-0000-0000-000000000020', '50000000-0000-0000-0000-000000000020', false, false, true, true, true, '00000000-0000-0000-0000-000000000001', NOW(), NOW()),
  ('72000000-0000-0000-0000-000000000021', '50000000-0000-0000-0000-000000000021', false, false, true, true, true, '00000000-0000-0000-0000-000000000001', NOW(), NOW()),
  ('72000000-0000-0000-0000-000000000022', '50000000-0000-0000-0000-000000000022', false, false, true, true, true, '00000000-0000-0000-0000-000000000001', NOW(), NOW()),
  ('72000000-0000-0000-0000-000000000023', '50000000-0000-0000-0000-000000000023', false, false, true, true, true, '00000000-0000-0000-0000-000000000001', NOW(), NOW()),
  ('72000000-0000-0000-0000-000000000024', '50000000-0000-0000-0000-000000000024', false, false, true, true, true, '00000000-0000-0000-0000-000000000001', NOW(), NOW()),
  ('72000000-0000-0000-0000-000000000025', '50000000-0000-0000-0000-000000000025', false, false, true, true, true, '00000000-0000-0000-0000-000000000001', NOW(), NOW())
ON CONFLICT ON CONSTRAINT hr_directory_privacy_employee_id_unique DO NOTHING;

-- ============================================================
-- Stage 6: Document Management — Seed Data
-- ============================================================

-- ============================================================
-- Document Categories
-- ============================================================
-- ID range: 80000000-0000-0000-0000-0000000000XX
INSERT INTO hr_document_categories (
  id, name, description, slug, parent_id, visibility, sort_order, icon, is_active,
  org_id, created_at, updated_at
) VALUES
  ('80000000-0000-0000-0000-000000000001',
   'HR Policies',
   'Company-wide human resource policies, codes of conduct, and workplace guidelines.',
   'hr-policies', NULL, 'all_employees', 1, 'Shield', true,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('80000000-0000-0000-0000-000000000002',
   'Employee Records',
   'Personal employment records, performance reviews, and disciplinary documents.',
   'employee-records', NULL, 'hr_only', 2, 'UserCircle', true,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('80000000-0000-0000-0000-000000000003',
   'Contracts',
   'Employment contracts, offer letters, NDAs, and other legal agreements.',
   'contracts', NULL, 'hr_only', 3, 'FileText', true,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('80000000-0000-0000-0000-000000000004',
   'Training Materials',
   'Training manuals, SOPs, food safety certifications, and onboarding guides.',
   'training-materials', NULL, 'all_employees', 4, 'GraduationCap', true,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('80000000-0000-0000-0000-000000000005',
   'Company Forms',
   'Reusable forms for leave requests, expense claims, incident reports, and other HR workflows.',
   'company-forms', NULL, 'all_employees', 5, 'ClipboardList', true,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  -- Sub-categories
  ('80000000-0000-0000-0000-000000000006',
   'Food Safety & HACCP',
   'SQF, HACCP, and ISO 9001 training documents and certifications.',
   'food-safety-haccp', '80000000-0000-0000-0000-000000000004', 'all_employees', 1, 'ShieldCheck', true,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('80000000-0000-0000-0000-000000000007',
   'Benefits & Compensation',
   'Benefits enrollment forms, salary structures, and compensation policies.',
   'benefits-compensation', '80000000-0000-0000-0000-000000000002', 'managers', 2, 'DollarSign', true,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW())
ON CONFLICT ON CONSTRAINT hr_document_categories_org_slug_unique DO NOTHING;

-- ============================================================
-- Document Templates
-- ============================================================
-- ID range: 81000000-0000-0000-0000-0000000000XX
INSERT INTO hr_document_templates (
  id, name, description, content, placeholders, category_id, status, is_active,
  org_id, created_at, updated_at
) VALUES
  ('81000000-0000-0000-0000-000000000001',
   'Offer Letter',
   'Standard offer letter template for new hires at Chickmont Foods Ltd.',
   '<h1>Offer of Employment</h1>
<p>Date: {{date}}</p>
<p>Dear {{employee_name}},</p>
<p>We are pleased to offer you the position of <strong>{{job_title}}</strong> in the <strong>{{department}}</strong> department at Chickmont Foods Ltd., effective {{start_date}}.</p>
<h2>Compensation</h2>
<p>Your starting salary will be <strong>{{salary}} BBD</strong> per annum, paid {{pay_frequency}}.</p>
<h2>Benefits</h2>
<p>You will be eligible for our standard benefits package, including:</p>
<ul>
<li>{{vacation_days}} days annual vacation leave</li>
<li>National Insurance Scheme (NIS) contributions</li>
<li>Health insurance coverage after probation</li>
</ul>
<h2>Probation</h2>
<p>This position includes a {{probation_months}}-month probationary period.</p>
<p>Please confirm your acceptance by signing and returning this letter by {{response_deadline}}.</p>
<p>Sincerely,<br/>{{hr_manager_name}}<br/>Human Resources Manager<br/>Chickmont Foods Ltd.</p>',
   '[{"key":"employee_name","label":"Employee Name","type":"text"},{"key":"job_title","label":"Job Title","type":"text"},{"key":"department","label":"Department","type":"text"},{"key":"start_date","label":"Start Date","type":"date"},{"key":"salary","label":"Annual Salary (BBD)","type":"number"},{"key":"pay_frequency","label":"Pay Frequency","type":"text"},{"key":"vacation_days","label":"Vacation Days","type":"number"},{"key":"probation_months","label":"Probation Period (months)","type":"number"},{"key":"response_deadline","label":"Response Deadline","type":"date"},{"key":"hr_manager_name","label":"HR Manager Name","type":"text"},{"key":"date","label":"Date","type":"date"}]',
   '80000000-0000-0000-0000-000000000003', 'active', true,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('81000000-0000-0000-0000-000000000002',
   'Employment Contract',
   'Standard employment contract for permanent full-time employees under Barbados labour law.',
   '<h1>Employment Contract</h1>
<p>This Employment Contract is entered into on {{date}} between:</p>
<p><strong>Employer:</strong> Chickmont Foods Ltd., Balls Plantation, Oistins, Christ Church, Barbados</p>
<p><strong>Employee:</strong> {{employee_name}}, National ID: {{national_id}}</p>
<h2>1. Position</h2>
<p>The Employee is hired as <strong>{{job_title}}</strong> in the <strong>{{department}}</strong> department, reporting to {{reports_to}}.</p>
<h2>2. Commencement</h2>
<p>Employment commences on {{start_date}}. The probationary period is {{probation_months}} months.</p>
<h2>3. Compensation</h2>
<p>Annual salary: <strong>{{salary}} BBD</strong>, payable {{pay_frequency}}.</p>
<h2>4. Working Hours</h2>
<p>Standard hours: {{hours_per_week}} hours per week, Monday to Friday, {{work_schedule}}.</p>
<h2>5. Leave Entitlements</h2>
<p>Annual vacation: {{vacation_days}} working days. Sick leave: as per the Holidays with Pay Act of Barbados.</p>
<h2>6. Termination</h2>
<p>Either party may terminate with {{notice_period}} written notice, subject to the Employment Rights Act.</p>
<h2>7. Confidentiality</h2>
<p>The Employee agrees to maintain confidentiality of proprietary information during and after employment.</p>
<p>Signed:</p>
<p>_________________________<br/>Employee: {{employee_name}}<br/>Date: {{signature_date}}</p>
<p>_________________________<br/>For Chickmont Foods Ltd.<br/>{{hr_manager_name}}, HR Manager<br/>Date: {{signature_date}}</p>',
   '[{"key":"employee_name","label":"Employee Name","type":"text"},{"key":"national_id","label":"National ID","type":"text"},{"key":"job_title","label":"Job Title","type":"text"},{"key":"department","label":"Department","type":"text"},{"key":"reports_to","label":"Reports To","type":"text"},{"key":"start_date","label":"Start Date","type":"date"},{"key":"probation_months","label":"Probation Period (months)","type":"number"},{"key":"salary","label":"Annual Salary (BBD)","type":"number"},{"key":"pay_frequency","label":"Pay Frequency","type":"text"},{"key":"hours_per_week","label":"Hours Per Week","type":"number"},{"key":"work_schedule","label":"Work Schedule","type":"text"},{"key":"vacation_days","label":"Vacation Days","type":"number"},{"key":"notice_period","label":"Notice Period","type":"text"},{"key":"hr_manager_name","label":"HR Manager Name","type":"text"},{"key":"date","label":"Date","type":"date"},{"key":"signature_date","label":"Signature Date","type":"date"}]',
   '80000000-0000-0000-0000-000000000003', 'active', true,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('81000000-0000-0000-0000-000000000003',
   'Non-Disclosure Agreement',
   'NDA template for employees with access to sensitive operational or financial information.',
   '<h1>Non-Disclosure Agreement</h1>
<p>Date: {{date}}</p>
<p>This Non-Disclosure Agreement ("NDA") is between Chickmont Foods Ltd. ("Company") and {{employee_name}} ("Employee").</p>
<h2>1. Confidential Information</h2>
<p>Confidential Information includes but is not limited to: trade secrets, production processes, feed formulations, customer lists, pricing strategies, financial data, and any proprietary operational information.</p>
<h2>2. Obligations</h2>
<p>The Employee agrees to:</p>
<ul>
<li>Not disclose Confidential Information to any third party without prior written consent.</li>
<li>Use Confidential Information solely for the purposes of employment duties.</li>
<li>Return all materials containing Confidential Information upon termination.</li>
</ul>
<h2>3. Duration</h2>
<p>This NDA remains in effect during employment and for {{nda_duration_years}} years following termination.</p>
<h2>4. Exceptions</h2>
<p>Obligations do not apply to information that: (a) becomes publicly available through no fault of the Employee; (b) was known before employment; (c) is required by law to be disclosed.</p>
<p>Signed:</p>
<p>_________________________<br/>{{employee_name}}<br/>Date: {{signature_date}}</p>
<p>_________________________<br/>{{hr_manager_name}}, HR Manager<br/>Chickmont Foods Ltd.<br/>Date: {{signature_date}}</p>',
   '[{"key":"employee_name","label":"Employee Name","type":"text"},{"key":"nda_duration_years","label":"NDA Duration (years)","type":"number"},{"key":"hr_manager_name","label":"HR Manager Name","type":"text"},{"key":"date","label":"Date","type":"date"},{"key":"signature_date","label":"Signature Date","type":"date"}]',
   '80000000-0000-0000-0000-000000000003', 'active', true,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('81000000-0000-0000-0000-000000000004',
   'Policy Acknowledgment',
   'Generic acknowledgment form for employees to confirm they have read and understood a company policy.',
   '<h1>Policy Acknowledgment Form</h1>
<p>Date: {{date}}</p>
<p>I, <strong>{{employee_name}}</strong>, Employee Number <strong>{{employee_number}}</strong>, acknowledge that I have received, read, and understood the following policy:</p>
<h2>Policy: {{policy_name}}</h2>
<p>Effective Date: {{policy_effective_date}}</p>
<p>I understand that:</p>
<ul>
<li>I am expected to comply with this policy as a condition of my employment.</li>
<li>Violation of this policy may result in disciplinary action, up to and including termination.</li>
<li>I may seek clarification from the HR Department if I have questions about any provision.</li>
</ul>
<p>Signed:</p>
<p>_________________________<br/>{{employee_name}}<br/>{{job_title}}, {{department}}<br/>Date: {{signature_date}}</p>',
   '[{"key":"employee_name","label":"Employee Name","type":"text"},{"key":"employee_number","label":"Employee Number","type":"text"},{"key":"policy_name","label":"Policy Name","type":"text"},{"key":"policy_effective_date","label":"Policy Effective Date","type":"date"},{"key":"job_title","label":"Job Title","type":"text"},{"key":"department","label":"Department","type":"text"},{"key":"date","label":"Date","type":"date"},{"key":"signature_date","label":"Signature Date","type":"date"}]',
   '80000000-0000-0000-0000-000000000005', 'active', true,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW())
ON CONFLICT ON CONSTRAINT hr_document_templates_org_name_unique DO NOTHING;

-- ============================================================
-- Sample Documents (linked to seed employees)
-- ============================================================
-- ID range: 82000000-0000-0000-0000-0000000000XX
-- These are "virtual" documents — no actual files in storage, but the metadata
-- records exist so the UI has data to display. storage_path references a
-- plausible org-scoped path matching the Storage RLS convention.
INSERT INTO hr_documents (
  id, title, description, file_name, file_type, file_size, storage_path, mime_type,
  category_id, tags, owner_employee_id, status, version_number, is_latest_version,
  expires_at, template_id,
  org_id, created_at, updated_at
) VALUES
  -- Company-wide policies (no owner — org-level docs)
  ('82000000-0000-0000-0000-000000000001',
   'Employee Handbook 2026',
   'Comprehensive guide to company policies, benefits, and workplace expectations for all Chickmont Foods employees.',
   'employee-handbook-2026.pdf', 'pdf', 2457600,
   '00000000-0000-0000-0000-000000000001/hr-policies/employee-handbook-2026.pdf',
   'application/pdf',
   '80000000-0000-0000-0000-000000000001',
   ARRAY['handbook', 'policies', '2026'],
   NULL, 'active', 1, true, NULL, NULL,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('82000000-0000-0000-0000-000000000002',
   'Code of Conduct',
   'Standards of professional behaviour, anti-harassment policies, and ethical guidelines.',
   'code-of-conduct.pdf', 'pdf', 524288,
   '00000000-0000-0000-0000-000000000001/hr-policies/code-of-conduct.pdf',
   'application/pdf',
   '80000000-0000-0000-0000-000000000001',
   ARRAY['conduct', 'ethics', 'policies'],
   NULL, 'active', 1, true, NULL, NULL,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  ('82000000-0000-0000-0000-000000000003',
   'Health & Safety Policy',
   'Workplace health and safety requirements in compliance with Barbados Safety and Health at Work Act.',
   'health-safety-policy.pdf', 'pdf', 819200,
   '00000000-0000-0000-0000-000000000001/hr-policies/health-safety-policy.pdf',
   'application/pdf',
   '80000000-0000-0000-0000-000000000001',
   ARRAY['safety', 'health', 'compliance'],
   NULL, 'active', 1, true, NULL, NULL,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  -- Training document (food safety)
  ('82000000-0000-0000-0000-000000000004',
   'SQF Practitioner Training Manual',
   'Safe Quality Food (SQF) practitioner training guide for processing and QA staff.',
   'sqf-training-manual-2026.pdf', 'pdf', 3145728,
   '00000000-0000-0000-0000-000000000001/training-materials/sqf-training-manual-2026.pdf',
   'application/pdf',
   '80000000-0000-0000-0000-000000000006',
   ARRAY['sqf', 'food-safety', 'training', 'certification'],
   NULL, 'active', 1, true,
   '2027-03-31T23:59:59Z', NULL,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  -- Employee-specific: offer letter for employee #001 (Keisha Brathwaite, GM)
  ('82000000-0000-0000-0000-000000000005',
   'Offer Letter — Keisha Brathwaite',
   'Signed offer letter for the General Manager position.',
   'offer-letter-ckm-0001.pdf', 'pdf', 204800,
   '00000000-0000-0000-0000-000000000001/contracts/offer-letter-ckm-0001.pdf',
   'application/pdf',
   '80000000-0000-0000-0000-000000000003',
   ARRAY['offer-letter', 'signed'],
   '50000000-0000-0000-0000-000000000001', 'active', 1, true, NULL,
   '81000000-0000-0000-0000-000000000001',
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  -- Employee-specific: employment contract for employee #005 (Marlon Haynes, Processing Supervisor)
  ('82000000-0000-0000-0000-000000000006',
   'Employment Contract — Marlon Haynes',
   'Signed employment contract for Processing Supervisor.',
   'contract-ckm-0005.pdf', 'pdf', 307200,
   '00000000-0000-0000-0000-000000000001/contracts/contract-ckm-0005.pdf',
   'application/pdf',
   '80000000-0000-0000-0000-000000000003',
   ARRAY['contract', 'signed'],
   '50000000-0000-0000-0000-000000000005', 'active', 1, true, NULL,
   '81000000-0000-0000-0000-000000000002',
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  -- NDA for employee #003 (Dario Ifill, Operations Manager)
  ('82000000-0000-0000-0000-000000000007',
   'NDA — Dario Ifill',
   'Non-disclosure agreement for the Operations Manager with access to production processes.',
   'nda-ckm-0003.pdf', 'pdf', 153600,
   '00000000-0000-0000-0000-000000000001/contracts/nda-ckm-0003.pdf',
   'application/pdf',
   '80000000-0000-0000-0000-000000000003',
   ARRAY['nda', 'signed', 'confidentiality'],
   '50000000-0000-0000-0000-000000000003', 'active', 1, true, NULL,
   '81000000-0000-0000-0000-000000000003',
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  -- Company form: incident report template (blank)
  ('82000000-0000-0000-0000-000000000008',
   'Workplace Incident Report Form',
   'Standard form for reporting workplace incidents, injuries, or near-misses.',
   'incident-report-form.pdf', 'pdf', 102400,
   '00000000-0000-0000-0000-000000000001/company-forms/incident-report-form.pdf',
   'application/pdf',
   '80000000-0000-0000-0000-000000000005',
   ARRAY['form', 'incident', 'safety'],
   NULL, 'active', 1, true, NULL, NULL,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  -- Expiring document: food handler permit for employee #010 (Rashida Sealy, QA Technician)
  ('82000000-0000-0000-0000-000000000009',
   'Food Handler Permit — Rashida Sealy',
   'Ministry of Health food handler permit, required for processing floor access.',
   'food-handler-permit-ckm-0010.pdf', 'pdf', 184320,
   '00000000-0000-0000-0000-000000000001/employee-records/food-handler-permit-ckm-0010.pdf',
   'application/pdf',
   '80000000-0000-0000-0000-000000000002',
   ARRAY['permit', 'food-handler', 'certification', 'expiring'],
   '50000000-0000-0000-0000-000000000010', 'active', 1, true,
   '2026-04-15T23:59:59Z', NULL,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW()),

  -- Draft document
  ('82000000-0000-0000-0000-000000000010',
   'Remote Work Policy (Draft)',
   'Proposed policy for remote and hybrid work arrangements.',
   'remote-work-policy-draft.docx', 'docx', 409600,
   '00000000-0000-0000-0000-000000000001/hr-policies/remote-work-policy-draft.docx',
   'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
   '80000000-0000-0000-0000-000000000001',
   ARRAY['draft', 'remote-work', 'policy'],
   NULL, 'draft', 1, true, NULL, NULL,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW())
ON CONFLICT DO NOTHING;

-- ============================================================
-- Document Expiration Alert (for the food handler permit)
-- ============================================================
-- ID range: 83000000-0000-0000-0000-0000000000XX
INSERT INTO hr_document_expiration_alerts (
  id, document_id, alert_days_before, is_recurring, status,
  next_alert_at, alert_count,
  org_id, created_at, updated_at
) VALUES
  ('83000000-0000-0000-0000-000000000001',
   '82000000-0000-0000-0000-000000000009',
   30, true, 'active',
   '2026-03-16T08:00:00Z', 0,
   '00000000-0000-0000-0000-000000000001', NOW(), NOW())
ON CONFLICT DO NOTHING;

-- ============================================================
-- Document Access Grants (sample)
-- ============================================================
-- ID range: 84000000-0000-0000-0000-0000000000XX
-- Give the HR department view access to the employee handbook
-- Give the QA department download access to SQF training manual
INSERT INTO hr_document_access (
  id, document_id, grantee_type, grantee_employee_id, grantee_department_id, grantee_role,
  access_type, org_id, granted_at
) VALUES
  -- All managers can view the employee handbook
  ('84000000-0000-0000-0000-000000000001',
   '82000000-0000-0000-0000-000000000001',
   'role', NULL, NULL, 'manager',
   'view',
   '00000000-0000-0000-0000-000000000001', NOW()),

  -- QA department gets download access to SQF manual
  ('84000000-0000-0000-0000-000000000002',
   '82000000-0000-0000-0000-000000000004',
   'department', NULL, '30000000-0000-0000-0000-000000000009', NULL,
   'download',
   '00000000-0000-0000-0000-000000000001', NOW()),

  -- Processing department gets download access to SQF manual
  ('84000000-0000-0000-0000-000000000003',
   '82000000-0000-0000-0000-000000000004',
   'department', NULL, '30000000-0000-0000-0000-000000000004', NULL,
   'download',
   '00000000-0000-0000-0000-000000000001', NOW()),

  -- Keisha Brathwaite (GM) has manage access to her own offer letter
  ('84000000-0000-0000-0000-000000000004',
   '82000000-0000-0000-0000-000000000005',
   'employee', '50000000-0000-0000-0000-000000000001', NULL, NULL,
   'manage',
   '00000000-0000-0000-0000-000000000001', NOW())
ON CONFLICT DO NOTHING;

-- ============================================================
-- Document Acknowledgments (sample — employees acknowledged handbook)
-- ============================================================
-- ID range: 85000000-0000-0000-0000-0000000000XX
INSERT INTO hr_document_acknowledgments (
  id, document_id, employee_id, acknowledged_at, ip_address, notes, org_id
) VALUES
  ('85000000-0000-0000-0000-000000000001',
   '82000000-0000-0000-0000-000000000001',
   '50000000-0000-0000-0000-000000000001',
   NOW() - INTERVAL '10 days', '192.168.1.100', NULL,
   '00000000-0000-0000-0000-000000000001'),

  ('85000000-0000-0000-0000-000000000002',
   '82000000-0000-0000-0000-000000000001',
   '50000000-0000-0000-0000-000000000003',
   NOW() - INTERVAL '9 days', '192.168.1.101', NULL,
   '00000000-0000-0000-0000-000000000001'),

  ('85000000-0000-0000-0000-000000000003',
   '82000000-0000-0000-0000-000000000001',
   '50000000-0000-0000-0000-000000000005',
   NOW() - INTERVAL '8 days', '192.168.1.102', NULL,
   '00000000-0000-0000-0000-000000000001'),

  -- Code of conduct acknowledgments
  ('85000000-0000-0000-0000-000000000004',
   '82000000-0000-0000-0000-000000000002',
   '50000000-0000-0000-0000-000000000001',
   NOW() - INTERVAL '10 days', '192.168.1.100', NULL,
   '00000000-0000-0000-0000-000000000001'),

  ('85000000-0000-0000-0000-000000000005',
   '82000000-0000-0000-0000-000000000002',
   '50000000-0000-0000-0000-000000000003',
   NOW() - INTERVAL '9 days', '192.168.1.101', NULL,
   '00000000-0000-0000-0000-000000000001')
ON CONFLICT DO NOTHING;

-- ============================================================
-- Auto-provision: link any existing auth user as admin
-- ============================================================
-- After `supabase start` + Google OAuth login, the auth.users row exists
-- but profiles/user_roles are empty. This backfills them so the app works.
INSERT INTO profiles (id, employee_id, email, role, org_id, created_at, updated_at)
SELECT
  u.id,
  '50000000-0000-0000-0000-000000000001', -- David Browne (CEO)
  u.email,
  'admin',
  '00000000-0000-0000-0000-000000000001',
  NOW(), NOW()
FROM auth.users u
WHERE NOT EXISTS (SELECT 1 FROM profiles p WHERE p.id = u.id)
ON CONFLICT DO NOTHING;

INSERT INTO user_roles (user_id, role, org_id, created_at)
SELECT
  u.id,
  'admin',
  '00000000-0000-0000-0000-000000000001',
  NOW()
FROM auth.users u
WHERE NOT EXISTS (SELECT 1 FROM user_roles r WHERE r.user_id = u.id)
ON CONFLICT DO NOTHING;

-- Set org_id in JWT app_metadata so RLS policies work
UPDATE auth.users
SET raw_app_meta_data = raw_app_meta_data || '{"org_id": "00000000-0000-0000-0000-000000000001"}'::jsonb
WHERE NOT (raw_app_meta_data ? 'org_id');
