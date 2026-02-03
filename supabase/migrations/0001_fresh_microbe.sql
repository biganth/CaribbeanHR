CREATE TYPE "public"."address_type" AS ENUM('home', 'mailing', 'emergency', 'other');--> statement-breakpoint
CREATE TYPE "public"."employment_status" AS ENUM('active', 'inactive', 'terminated', 'on_leave', 'suspended');--> statement-breakpoint
CREATE TYPE "public"."employment_type" AS ENUM('full_time', 'part_time', 'contract', 'temporary', 'intern');--> statement-breakpoint
CREATE TYPE "public"."gender" AS ENUM('male', 'female', 'non_binary', 'other', 'prefer_not_to_say');--> statement-breakpoint
CREATE TYPE "public"."marital_status" AS ENUM('single', 'married', 'divorced', 'widowed', 'separated', 'domestic_partnership');--> statement-breakpoint
CREATE TYPE "public"."pay_frequency" AS ENUM('weekly', 'biweekly', 'semi_monthly', 'monthly', 'annually');--> statement-breakpoint
CREATE TYPE "public"."pay_type" AS ENUM('salary', 'hourly', 'commission', 'piece_rate');--> statement-breakpoint
CREATE TYPE "public"."change_type" AS ENUM('hire', 'promotion', 'demotion', 'transfer', 'title_change', 'department_change', 'salary_change', 'status_change', 'termination', 'rehire');--> statement-breakpoint
CREATE TYPE "public"."custom_field_entity" AS ENUM('employees', 'departments', 'locations');--> statement-breakpoint
CREATE TYPE "public"."custom_field_type" AS ENUM('text', 'number', 'date', 'boolean', 'select', 'multi_select', 'url', 'email', 'phone');--> statement-breakpoint
CREATE TYPE "public"."permission_action" AS ENUM('create', 'read', 'update', 'delete', 'approve', 'export');--> statement-breakpoint
CREATE TYPE "public"."permission_module" AS ENUM('hr_employees', 'hr_departments', 'time_off', 'onboarding', 'documents', 'reports', 'settings');--> statement-breakpoint
CREATE TYPE "public"."role" AS ENUM('super_admin', 'admin', 'hr_manager', 'manager', 'employee');--> statement-breakpoint
CREATE TYPE "public"."audit_action" AS ENUM('INSERT', 'UPDATE', 'DELETE');--> statement-breakpoint
CREATE TYPE "public"."accrual_start_date" AS ENUM('hire_date', 'calendar_year', 'fiscal_year', 'custom');--> statement-breakpoint
CREATE TYPE "public"."accrual_type" AS ENUM('none', 'annual', 'monthly', 'bi_weekly', 'weekly', 'per_pay_period', 'hours_worked');--> statement-breakpoint
CREATE TYPE "public"."accrual_unit" AS ENUM('days', 'hours');--> statement-breakpoint
CREATE TYPE "public"."policy_type" AS ENUM('vacation', 'sick', 'personal', 'bereavement', 'maternity', 'paternity', 'unpaid', 'public_holiday', 'compensatory', 'other');--> statement-breakpoint
CREATE TYPE "public"."adjustment_type" AS ENUM('manual', 'accrual', 'carryover', 'expiry', 'correction', 'payout');--> statement-breakpoint
CREATE TYPE "public"."day_portion" AS ENUM('full', 'first_half', 'second_half');--> statement-breakpoint
CREATE TYPE "public"."time_off_request_status" AS ENUM('draft', 'pending', 'approved', 'denied', 'cancelled', 'withdrawn');--> statement-breakpoint
CREATE TYPE "public"."approval_action" AS ENUM('submitted', 'approved', 'denied', 'cancelled', 'withdrawn', 'escalated', 'delegated');--> statement-breakpoint
CREATE TYPE "public"."notification_type" AS ENUM('time_off_request', 'time_off_approved', 'time_off_denied', 'time_off_cancelled', 'general');--> statement-breakpoint
CREATE TABLE "hr_divisions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" uuid NOT NULL,
	"name" varchar(255) NOT NULL,
	"code" varchar(50),
	"description" text,
	"division_head_id" uuid,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "hr_divisions_org_id_code_unique" UNIQUE("org_id","code")
);
--> statement-breakpoint
CREATE TABLE "hr_locations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" uuid NOT NULL,
	"name" varchar(255) NOT NULL,
	"address_line_1" varchar(255),
	"address_line_2" varchar(255),
	"city" varchar(100),
	"parish" varchar(100),
	"postal_code" varchar(20),
	"country" varchar(100) DEFAULT 'Barbados' NOT NULL,
	"phone" varchar(50),
	"timezone" varchar(100) DEFAULT 'America/Barbados' NOT NULL,
	"is_headquarters" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "hr_departments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" uuid NOT NULL,
	"name" varchar(255) NOT NULL,
	"code" varchar(50) NOT NULL,
	"description" text,
	"parent_id" uuid,
	"department_head_id" uuid,
	"cost_center" varchar(50),
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "hr_departments_org_id_code_unique" UNIQUE("org_id","code")
);
--> statement-breakpoint
CREATE TABLE "hr_job_titles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" uuid NOT NULL,
	"title" varchar(255) NOT NULL,
	"description" text,
	"pay_grade" text,
	"min_salary" numeric(12, 2) NOT NULL,
	"max_salary" numeric(12, 2) NOT NULL,
	"currency" varchar(3) DEFAULT 'BBD' NOT NULL,
	"department_id" uuid,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "hr_employee_addresses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" uuid NOT NULL,
	"employee_id" uuid NOT NULL,
	"address_type" "address_type" NOT NULL,
	"address_line_1" varchar(255) NOT NULL,
	"address_line_2" varchar(255),
	"city" varchar(100) NOT NULL,
	"parish" varchar(100),
	"postal_code" varchar(20),
	"country" varchar(100) DEFAULT 'Barbados' NOT NULL,
	"is_primary" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "hr_employees" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"first_name" varchar(100) NOT NULL,
	"middle_name" varchar(100),
	"last_name" varchar(100) NOT NULL,
	"preferred_name" varchar(100),
	"date_of_birth" date,
	"gender" "gender",
	"marital_status" "marital_status",
	"nationality" varchar(100),
	"personal_email" varchar(255),
	"work_email" varchar(255) NOT NULL,
	"personal_phone" varchar(50),
	"work_phone" varchar(50),
	"mobile_phone" varchar(50),
	"employee_number" varchar(50) NOT NULL,
	"hire_date" date NOT NULL,
	"original_hire_date" date,
	"termination_date" date,
	"employment_status" "employment_status" DEFAULT 'active' NOT NULL,
	"employment_type" "employment_type" DEFAULT 'full_time' NOT NULL,
	"job_title_id" uuid,
	"department_id" uuid,
	"division_id" uuid,
	"location_id" uuid,
	"reports_to" uuid,
	"salary_amount" numeric(12, 2),
	"salary_currency" varchar(3) DEFAULT 'BBD' NOT NULL,
	"pay_frequency" "pay_frequency",
	"pay_type" "pay_type",
	"national_id" varchar(50),
	"nis_number" varchar(50),
	"tax_id" varchar(50),
	"work_permit_number" varchar(100),
	"work_permit_expiry" date,
	"emergency_contact_name" varchar(255),
	"emergency_contact_relationship" varchar(100),
	"emergency_contact_phone" varchar(50),
	"org_id" uuid NOT NULL,
	"profile_photo_url" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"created_by" uuid,
	"updated_by" uuid,
	CONSTRAINT "hr_employees_org_id_work_email_unique" UNIQUE("org_id","work_email"),
	CONSTRAINT "hr_employees_org_id_employee_number_unique" UNIQUE("org_id","employee_number")
);
--> statement-breakpoint
CREATE TABLE "hr_employment_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"employee_id" uuid NOT NULL,
	"effective_date" date NOT NULL,
	"change_type" "change_type" NOT NULL,
	"previous_job_title_id" uuid,
	"previous_department_id" uuid,
	"previous_location_id" uuid,
	"previous_reports_to" uuid,
	"previous_salary" numeric(12, 2),
	"previous_employment_status" text,
	"new_job_title_id" uuid,
	"new_department_id" uuid,
	"new_location_id" uuid,
	"new_reports_to" uuid,
	"new_salary" numeric(12, 2),
	"new_employment_status" text,
	"reason" text,
	"notes" text,
	"approved_by" uuid,
	"approved_at" timestamp with time zone,
	"org_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid
);
--> statement-breakpoint
CREATE TABLE "hr_custom_field_definitions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" uuid NOT NULL,
	"field_name" varchar(255) NOT NULL,
	"field_key" varchar(100) NOT NULL,
	"field_type" "custom_field_type" NOT NULL,
	"options" jsonb,
	"is_required" boolean DEFAULT false NOT NULL,
	"applies_to" "custom_field_entity" DEFAULT 'employees' NOT NULL,
	"display_order" integer DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hr_custom_field_definitions_org_id_field_key_unique" UNIQUE("org_id","field_key")
);
--> statement-breakpoint
CREATE TABLE "hr_custom_field_values" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"field_definition_id" uuid NOT NULL,
	"entity_type" "custom_field_entity" NOT NULL,
	"entity_id" uuid NOT NULL,
	"value_text" text,
	"value_number" numeric(15, 4),
	"value_date" date,
	"value_boolean" boolean,
	"value_json" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "permissions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(100) NOT NULL,
	"description" text,
	"module" "permission_module" NOT NULL,
	"action" "permission_action" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "permissions_name_unique" UNIQUE("name"),
	CONSTRAINT "permissions_module_action_unique" UNIQUE("module","action")
);
--> statement-breakpoint
CREATE TABLE "profiles" (
	"id" uuid PRIMARY KEY NOT NULL,
	"employee_id" uuid,
	"email" varchar(255) NOT NULL,
	"role" "role" DEFAULT 'employee' NOT NULL,
	"avatar_url" text,
	"last_login_at" timestamp with time zone,
	"login_count" integer DEFAULT 0 NOT NULL,
	"org_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "role_permissions" (
	"role" "role" NOT NULL,
	"permission_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "role_permissions_role_permission_id_pk" PRIMARY KEY("role","permission_id")
);
--> statement-breakpoint
CREATE TABLE "user_roles" (
	"user_id" uuid NOT NULL,
	"role" "role" NOT NULL,
	"org_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_roles_user_id_role_org_id_pk" PRIMARY KEY("user_id","role","org_id")
);
--> statement-breakpoint
CREATE TABLE "audit_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"org_id" uuid NOT NULL,
	"table_name" varchar(255) NOT NULL,
	"record_id" uuid NOT NULL,
	"action" "audit_action" NOT NULL,
	"old_data" jsonb,
	"new_data" jsonb,
	"changed_fields" text[],
	"user_id" uuid,
	"ip_address" "inet",
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "hr_time_off_policies" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(255) NOT NULL,
	"code" varchar(50) NOT NULL,
	"description" text,
	"policy_type" "policy_type" NOT NULL,
	"accrual_type" "accrual_type" DEFAULT 'none' NOT NULL,
	"accrual_amount" numeric(10, 4) DEFAULT '0' NOT NULL,
	"accrual_unit" "accrual_unit" DEFAULT 'days' NOT NULL,
	"accrual_start_date" "accrual_start_date",
	"max_balance" numeric(10, 2),
	"max_carryover" numeric(10, 2),
	"carryover_expiry_months" integer,
	"min_increment" numeric(10, 2) DEFAULT '0.5' NOT NULL,
	"waiting_period_days" integer DEFAULT 0 NOT NULL,
	"requires_approval" boolean DEFAULT true NOT NULL,
	"requires_documentation" boolean DEFAULT false NOT NULL,
	"min_notice_days" integer DEFAULT 0,
	"max_consecutive_days" integer,
	"is_paid" boolean DEFAULT true NOT NULL,
	"pay_percentage" numeric(5, 2) DEFAULT '100.00',
	"is_statutory" boolean DEFAULT false NOT NULL,
	"statutory_minimum" numeric(10, 2),
	"color_hex" varchar(7) DEFAULT '#3B82F6',
	"display_order" integer DEFAULT 0 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"org_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"created_by" uuid,
	"updated_by" uuid,
	CONSTRAINT "hr_time_off_policies_org_id_code_unique" UNIQUE("org_id","code")
);
--> statement-breakpoint
CREATE TABLE "hr_time_off_balances" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"employee_id" uuid NOT NULL,
	"policy_id" uuid NOT NULL,
	"balance_year" integer NOT NULL,
	"opening_balance" numeric(10, 2) DEFAULT '0' NOT NULL,
	"accrued" numeric(10, 2) DEFAULT '0' NOT NULL,
	"used" numeric(10, 2) DEFAULT '0' NOT NULL,
	"pending" numeric(10, 2) DEFAULT '0' NOT NULL,
	"adjustment" numeric(10, 2) DEFAULT '0' NOT NULL,
	"carryover_from_previous" numeric(10, 2) DEFAULT '0' NOT NULL,
	"carryover_expired" numeric(10, 2) DEFAULT '0' NOT NULL,
	"last_accrual_date" date,
	"org_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hr_time_off_balances_employee_policy_year_unique" UNIQUE("employee_id","policy_id","balance_year")
);
--> statement-breakpoint
CREATE TABLE "hr_time_off_balance_adjustments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"balance_id" uuid NOT NULL,
	"adjustment_type" "adjustment_type" NOT NULL,
	"amount" numeric(10, 2) NOT NULL,
	"previous_balance" numeric(10, 2) NOT NULL,
	"new_balance" numeric(10, 2) NOT NULL,
	"reason" text,
	"effective_date" date NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid
);
--> statement-breakpoint
CREATE TABLE "hr_time_off_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"employee_id" uuid NOT NULL,
	"policy_id" uuid NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date NOT NULL,
	"start_half" "day_portion" DEFAULT 'full',
	"end_half" "day_portion" DEFAULT 'full',
	"total_days" numeric(10, 2) NOT NULL,
	"total_hours" numeric(10, 2),
	"status" time_off_request_status DEFAULT 'pending' NOT NULL,
	"employee_notes" text,
	"approver_id" uuid,
	"approver_notes" text,
	"approved_at" timestamp with time zone,
	"denied_at" timestamp with time zone,
	"documentation_url" text,
	"cancelled_at" timestamp with time zone,
	"cancelled_by" uuid,
	"cancellation_reason" text,
	"org_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "hr_time_off_approval_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"request_id" uuid NOT NULL,
	"action" "approval_action" NOT NULL,
	"actor_id" uuid NOT NULL,
	"notes" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "hr_public_holidays" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(255) NOT NULL,
	"date" date NOT NULL,
	"year" integer NOT NULL,
	"is_observed" boolean DEFAULT true NOT NULL,
	"observed_date" date,
	"country" varchar(100) DEFAULT 'Barbados' NOT NULL,
	"is_mandatory" boolean DEFAULT true NOT NULL,
	"org_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	CONSTRAINT "hr_public_holidays_org_name_year_unique" UNIQUE("org_id","name","year")
);
--> statement-breakpoint
CREATE TABLE "hr_time_off_calendar" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"employee_id" uuid NOT NULL,
	"request_id" uuid,
	"policy_id" uuid,
	"public_holiday_id" uuid,
	"date" date NOT NULL,
	"day_portion" "day_portion" DEFAULT 'full' NOT NULL,
	"is_public_holiday" boolean DEFAULT false NOT NULL,
	"org_id" uuid NOT NULL,
	CONSTRAINT "hr_time_off_calendar_employee_date_portion_unique" UNIQUE("employee_id","date","day_portion")
);
--> statement-breakpoint
CREATE TABLE "hr_notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"recipient_id" uuid NOT NULL,
	"notification_type" "notification_type" NOT NULL,
	"title" varchar(255) NOT NULL,
	"message" text,
	"action_url" text,
	"is_read" boolean DEFAULT false NOT NULL,
	"read_at" timestamp with time zone,
	"entity_type" varchar(100),
	"entity_id" uuid,
	"org_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid
);
--> statement-breakpoint
ALTER TABLE "hr_divisions" ADD CONSTRAINT "hr_divisions_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_locations" ADD CONSTRAINT "hr_locations_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_job_titles" ADD CONSTRAINT "hr_job_titles_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_job_titles" ADD CONSTRAINT "hr_job_titles_department_id_hr_departments_id_fk" FOREIGN KEY ("department_id") REFERENCES "public"."hr_departments"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_employee_addresses" ADD CONSTRAINT "hr_employee_addresses_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_employees" ADD CONSTRAINT "hr_employees_job_title_id_hr_job_titles_id_fk" FOREIGN KEY ("job_title_id") REFERENCES "public"."hr_job_titles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_employees" ADD CONSTRAINT "hr_employees_department_id_hr_departments_id_fk" FOREIGN KEY ("department_id") REFERENCES "public"."hr_departments"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_employees" ADD CONSTRAINT "hr_employees_division_id_hr_divisions_id_fk" FOREIGN KEY ("division_id") REFERENCES "public"."hr_divisions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_employees" ADD CONSTRAINT "hr_employees_location_id_hr_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."hr_locations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_employees" ADD CONSTRAINT "hr_employees_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_employment_history" ADD CONSTRAINT "hr_employment_history_employee_id_hr_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."hr_employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_employment_history" ADD CONSTRAINT "hr_employment_history_previous_job_title_id_hr_job_titles_id_fk" FOREIGN KEY ("previous_job_title_id") REFERENCES "public"."hr_job_titles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_employment_history" ADD CONSTRAINT "hr_employment_history_previous_department_id_hr_departments_id_fk" FOREIGN KEY ("previous_department_id") REFERENCES "public"."hr_departments"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_employment_history" ADD CONSTRAINT "hr_employment_history_previous_location_id_hr_locations_id_fk" FOREIGN KEY ("previous_location_id") REFERENCES "public"."hr_locations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_employment_history" ADD CONSTRAINT "hr_employment_history_new_job_title_id_hr_job_titles_id_fk" FOREIGN KEY ("new_job_title_id") REFERENCES "public"."hr_job_titles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_employment_history" ADD CONSTRAINT "hr_employment_history_new_department_id_hr_departments_id_fk" FOREIGN KEY ("new_department_id") REFERENCES "public"."hr_departments"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_employment_history" ADD CONSTRAINT "hr_employment_history_new_location_id_hr_locations_id_fk" FOREIGN KEY ("new_location_id") REFERENCES "public"."hr_locations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_employment_history" ADD CONSTRAINT "hr_employment_history_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_custom_field_definitions" ADD CONSTRAINT "hr_custom_field_definitions_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_custom_field_values" ADD CONSTRAINT "hr_custom_field_values_field_definition_id_hr_custom_field_definitions_id_fk" FOREIGN KEY ("field_definition_id") REFERENCES "public"."hr_custom_field_definitions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_employee_id_hr_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."hr_employees"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "profiles" ADD CONSTRAINT "profiles_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "role_permissions" ADD CONSTRAINT "role_permissions_permission_id_permissions_id_fk" FOREIGN KEY ("permission_id") REFERENCES "public"."permissions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_roles" ADD CONSTRAINT "user_roles_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_time_off_policies" ADD CONSTRAINT "hr_time_off_policies_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_time_off_balances" ADD CONSTRAINT "hr_time_off_balances_employee_id_hr_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."hr_employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_time_off_balances" ADD CONSTRAINT "hr_time_off_balances_policy_id_hr_time_off_policies_id_fk" FOREIGN KEY ("policy_id") REFERENCES "public"."hr_time_off_policies"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_time_off_balances" ADD CONSTRAINT "hr_time_off_balances_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_time_off_balance_adjustments" ADD CONSTRAINT "hr_time_off_balance_adjustments_balance_id_hr_time_off_balances_id_fk" FOREIGN KEY ("balance_id") REFERENCES "public"."hr_time_off_balances"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_time_off_requests" ADD CONSTRAINT "hr_time_off_requests_employee_id_hr_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."hr_employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_time_off_requests" ADD CONSTRAINT "hr_time_off_requests_policy_id_hr_time_off_policies_id_fk" FOREIGN KEY ("policy_id") REFERENCES "public"."hr_time_off_policies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_time_off_requests" ADD CONSTRAINT "hr_time_off_requests_approver_id_hr_employees_id_fk" FOREIGN KEY ("approver_id") REFERENCES "public"."hr_employees"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_time_off_requests" ADD CONSTRAINT "hr_time_off_requests_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_time_off_approval_history" ADD CONSTRAINT "hr_time_off_approval_history_request_id_hr_time_off_requests_id_fk" FOREIGN KEY ("request_id") REFERENCES "public"."hr_time_off_requests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_public_holidays" ADD CONSTRAINT "hr_public_holidays_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_time_off_calendar" ADD CONSTRAINT "hr_time_off_calendar_employee_id_hr_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."hr_employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_time_off_calendar" ADD CONSTRAINT "hr_time_off_calendar_request_id_hr_time_off_requests_id_fk" FOREIGN KEY ("request_id") REFERENCES "public"."hr_time_off_requests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_time_off_calendar" ADD CONSTRAINT "hr_time_off_calendar_policy_id_hr_time_off_policies_id_fk" FOREIGN KEY ("policy_id") REFERENCES "public"."hr_time_off_policies"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_time_off_calendar" ADD CONSTRAINT "hr_time_off_calendar_public_holiday_id_hr_public_holidays_id_fk" FOREIGN KEY ("public_holiday_id") REFERENCES "public"."hr_public_holidays"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_time_off_calendar" ADD CONSTRAINT "hr_time_off_calendar_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_notifications" ADD CONSTRAINT "hr_notifications_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "hr_divisions_org_id_idx" ON "hr_divisions" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "hr_locations_org_id_idx" ON "hr_locations" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "hr_departments_org_id_idx" ON "hr_departments" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "hr_departments_parent_id_idx" ON "hr_departments" USING btree ("parent_id");--> statement-breakpoint
CREATE INDEX "hr_job_titles_org_id_idx" ON "hr_job_titles" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "hr_job_titles_department_id_idx" ON "hr_job_titles" USING btree ("department_id");--> statement-breakpoint
CREATE INDEX "hr_employee_addresses_org_id_idx" ON "hr_employee_addresses" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "hr_employee_addresses_employee_id_idx" ON "hr_employee_addresses" USING btree ("employee_id");--> statement-breakpoint
CREATE INDEX "hr_employees_org_id_idx" ON "hr_employees" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "hr_employees_department_id_idx" ON "hr_employees" USING btree ("department_id");--> statement-breakpoint
CREATE INDEX "hr_employees_division_id_idx" ON "hr_employees" USING btree ("division_id");--> statement-breakpoint
CREATE INDEX "hr_employees_location_id_idx" ON "hr_employees" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "hr_employees_reports_to_idx" ON "hr_employees" USING btree ("reports_to");--> statement-breakpoint
CREATE INDEX "hr_employees_employment_status_idx" ON "hr_employees" USING btree ("employment_status");--> statement-breakpoint
CREATE INDEX "hr_employees_employee_number_idx" ON "hr_employees" USING btree ("employee_number");--> statement-breakpoint
CREATE INDEX "hr_employment_history_employee_id_idx" ON "hr_employment_history" USING btree ("employee_id");--> statement-breakpoint
CREATE INDEX "hr_employment_history_effective_date_idx" ON "hr_employment_history" USING btree ("effective_date");--> statement-breakpoint
CREATE INDEX "hr_employment_history_org_id_idx" ON "hr_employment_history" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "hr_custom_field_definitions_org_id_idx" ON "hr_custom_field_definitions" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "hr_custom_field_values_entity_idx" ON "hr_custom_field_values" USING btree ("entity_type","entity_id");--> statement-breakpoint
CREATE INDEX "hr_custom_field_values_field_definition_id_idx" ON "hr_custom_field_values" USING btree ("field_definition_id");--> statement-breakpoint
CREATE INDEX "permissions_module_idx" ON "permissions" USING btree ("module");--> statement-breakpoint
CREATE INDEX "profiles_org_id_idx" ON "profiles" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "profiles_employee_id_idx" ON "profiles" USING btree ("employee_id");--> statement-breakpoint
CREATE INDEX "profiles_role_idx" ON "profiles" USING btree ("role");--> statement-breakpoint
CREATE INDEX "role_permissions_role_idx" ON "role_permissions" USING btree ("role");--> statement-breakpoint
CREATE INDEX "user_roles_user_id_idx" ON "user_roles" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "user_roles_org_id_idx" ON "user_roles" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "user_roles_role_idx" ON "user_roles" USING btree ("role");--> statement-breakpoint
CREATE INDEX "audit_log_table_name_record_id_idx" ON "audit_log" USING btree ("table_name","record_id");--> statement-breakpoint
CREATE INDEX "audit_log_org_id_idx" ON "audit_log" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "audit_log_created_at_idx" ON "audit_log" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "hr_time_off_policies_org_id_idx" ON "hr_time_off_policies" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "hr_time_off_policies_policy_type_idx" ON "hr_time_off_policies" USING btree ("policy_type");--> statement-breakpoint
CREATE INDEX "hr_time_off_balances_employee_id_idx" ON "hr_time_off_balances" USING btree ("employee_id");--> statement-breakpoint
CREATE INDEX "hr_time_off_balances_policy_id_idx" ON "hr_time_off_balances" USING btree ("policy_id");--> statement-breakpoint
CREATE INDEX "hr_time_off_balances_year_idx" ON "hr_time_off_balances" USING btree ("balance_year");--> statement-breakpoint
CREATE INDEX "hr_time_off_balances_org_id_idx" ON "hr_time_off_balances" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "hr_time_off_balance_adj_balance_id_idx" ON "hr_time_off_balance_adjustments" USING btree ("balance_id");--> statement-breakpoint
CREATE INDEX "hr_time_off_requests_employee_id_idx" ON "hr_time_off_requests" USING btree ("employee_id");--> statement-breakpoint
CREATE INDEX "hr_time_off_requests_dates_idx" ON "hr_time_off_requests" USING btree ("start_date","end_date");--> statement-breakpoint
CREATE INDEX "hr_time_off_requests_status_idx" ON "hr_time_off_requests" USING btree ("status");--> statement-breakpoint
CREATE INDEX "hr_time_off_requests_approver_id_idx" ON "hr_time_off_requests" USING btree ("approver_id");--> statement-breakpoint
CREATE INDEX "hr_time_off_requests_org_id_idx" ON "hr_time_off_requests" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "hr_time_off_approval_history_request_id_idx" ON "hr_time_off_approval_history" USING btree ("request_id");--> statement-breakpoint
CREATE INDEX "hr_public_holidays_date_idx" ON "hr_public_holidays" USING btree ("date");--> statement-breakpoint
CREATE INDEX "hr_public_holidays_year_idx" ON "hr_public_holidays" USING btree ("year");--> statement-breakpoint
CREATE INDEX "hr_public_holidays_org_id_idx" ON "hr_public_holidays" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "hr_time_off_calendar_date_idx" ON "hr_time_off_calendar" USING btree ("date");--> statement-breakpoint
CREATE INDEX "hr_time_off_calendar_employee_id_idx" ON "hr_time_off_calendar" USING btree ("employee_id");--> statement-breakpoint
CREATE INDEX "hr_time_off_calendar_org_id_idx" ON "hr_time_off_calendar" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "hr_notifications_recipient_id_idx" ON "hr_notifications" USING btree ("recipient_id");--> statement-breakpoint
CREATE INDEX "hr_notifications_is_read_idx" ON "hr_notifications" USING btree ("is_read");--> statement-breakpoint
CREATE INDEX "hr_notifications_org_id_idx" ON "hr_notifications" USING btree ("org_id");--> statement-breakpoint
-- Custom: Add GENERATED ALWAYS AS computed column for current_balance
ALTER TABLE "hr_time_off_balances" ADD COLUMN "current_balance" numeric(10, 2) GENERATED ALWAYS AS (
  "opening_balance" + "accrued" + "adjustment" + "carryover_from_previous" - "used" - "pending" - "carryover_expired"
) STORED;