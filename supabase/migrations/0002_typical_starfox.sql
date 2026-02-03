CREATE TYPE "public"."onboarding_assignment_type" AS ENUM('specific_user', 'manager', 'hr_contact', 'buddy', 'employee');--> statement-breakpoint
CREATE TYPE "public"."onboarding_phase" AS ENUM('pre_boarding', 'day_one', 'first_week', 'first_month', 'ongoing');--> statement-breakpoint
CREATE TYPE "public"."onboarding_task_category" AS ENUM('paperwork', 'system_access', 'training', 'introduction', 'equipment', 'compliance', 'other');--> statement-breakpoint
CREATE TYPE "public"."onboarding_session_status" AS ENUM('not_started', 'in_progress', 'completed', 'cancelled', 'on_hold');--> statement-breakpoint
CREATE TYPE "public"."onboarding_task_status" AS ENUM('pending', 'in_progress', 'completed', 'skipped', 'blocked');--> statement-breakpoint
ALTER TYPE "public"."notification_type" ADD VALUE 'onboarding_task_assigned' BEFORE 'general';--> statement-breakpoint
ALTER TYPE "public"."notification_type" ADD VALUE 'onboarding_task_due_soon' BEFORE 'general';--> statement-breakpoint
ALTER TYPE "public"."notification_type" ADD VALUE 'onboarding_task_overdue' BEFORE 'general';--> statement-breakpoint
ALTER TYPE "public"."notification_type" ADD VALUE 'onboarding_task_completed' BEFORE 'general';--> statement-breakpoint
ALTER TYPE "public"."notification_type" ADD VALUE 'onboarding_session_started' BEFORE 'general';--> statement-breakpoint
ALTER TYPE "public"."notification_type" ADD VALUE 'onboarding_session_completed' BEFORE 'general';--> statement-breakpoint
ALTER TYPE "public"."notification_type" ADD VALUE 'onboarding_reminder' BEFORE 'general';--> statement-breakpoint
CREATE TABLE "hr_onboarding_task_templates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"template_id" uuid NOT NULL,
	"title" varchar(255) NOT NULL,
	"description" text,
	"phase" "onboarding_phase" DEFAULT 'first_week' NOT NULL,
	"category" "onboarding_task_category" DEFAULT 'other' NOT NULL,
	"assignment_type" "onboarding_assignment_type" DEFAULT 'hr_contact' NOT NULL,
	"assigned_to_user_id" uuid,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"due_days_after_start" integer,
	"is_mandatory" boolean DEFAULT true NOT NULL,
	"requires_document_upload" boolean DEFAULT false NOT NULL,
	"org_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "hr_onboarding_templates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(255) NOT NULL,
	"code" varchar(50) NOT NULL,
	"description" text,
	"department_id" uuid,
	"employment_type" varchar(50),
	"estimated_duration_days" integer,
	"is_default" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"org_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	"created_by" uuid,
	"updated_by" uuid,
	CONSTRAINT "hr_onboarding_templates_org_id_code_unique" UNIQUE("org_id","code")
);
--> statement-breakpoint
CREATE TABLE "hr_onboarding_checklist_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"label" varchar(255) NOT NULL,
	"is_completed" boolean DEFAULT false NOT NULL,
	"completed_at" timestamp with time zone,
	"completed_by" uuid,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"org_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "hr_onboarding_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"employee_id" uuid NOT NULL,
	"template_id" uuid NOT NULL,
	"start_date" date NOT NULL,
	"expected_end_date" date,
	"completed_date" date,
	"status" "onboarding_session_status" DEFAULT 'not_started' NOT NULL,
	"total_tasks" integer DEFAULT 0 NOT NULL,
	"completed_tasks" integer DEFAULT 0 NOT NULL,
	"progress_percentage" integer GENERATED ALWAYS AS (CASE WHEN total_tasks = 0 THEN 0 ELSE ROUND((completed_tasks::numeric / total_tasks::numeric) * 100) END) STORED NOT NULL,
	"hr_contact_id" uuid,
	"buddy_id" uuid,
	"notes" text,
	"org_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid
);
--> statement-breakpoint
CREATE TABLE "hr_onboarding_task_documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"task_id" uuid NOT NULL,
	"session_id" uuid NOT NULL,
	"file_name" varchar(255) NOT NULL,
	"file_type" varchar(100),
	"file_size" integer,
	"storage_path" text NOT NULL,
	"org_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"uploaded_by" uuid
);
--> statement-breakpoint
CREATE TABLE "hr_onboarding_tasks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"task_template_id" uuid,
	"title" varchar(255) NOT NULL,
	"description" text,
	"phase" varchar(50) DEFAULT 'first_week' NOT NULL,
	"category" varchar(50) DEFAULT 'other' NOT NULL,
	"assignment_type" varchar(50) DEFAULT 'hr_contact' NOT NULL,
	"assigned_to_id" uuid,
	"status" "onboarding_task_status" DEFAULT 'pending' NOT NULL,
	"completed_at" timestamp with time zone,
	"completed_by" uuid,
	"skipped_reason" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"due_date" date,
	"is_mandatory" boolean DEFAULT true NOT NULL,
	"requires_document_upload" boolean DEFAULT false NOT NULL,
	"notes" text,
	"org_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "hr_onboarding_task_templates" ADD CONSTRAINT "hr_onboarding_task_templates_template_id_hr_onboarding_templates_id_fk" FOREIGN KEY ("template_id") REFERENCES "public"."hr_onboarding_templates"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_onboarding_task_templates" ADD CONSTRAINT "hr_onboarding_task_templates_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_onboarding_templates" ADD CONSTRAINT "hr_onboarding_templates_department_id_hr_departments_id_fk" FOREIGN KEY ("department_id") REFERENCES "public"."hr_departments"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_onboarding_templates" ADD CONSTRAINT "hr_onboarding_templates_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_onboarding_checklist_items" ADD CONSTRAINT "hr_onboarding_checklist_items_session_id_hr_onboarding_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."hr_onboarding_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_onboarding_checklist_items" ADD CONSTRAINT "hr_onboarding_checklist_items_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_onboarding_sessions" ADD CONSTRAINT "hr_onboarding_sessions_employee_id_hr_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."hr_employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_onboarding_sessions" ADD CONSTRAINT "hr_onboarding_sessions_template_id_hr_onboarding_templates_id_fk" FOREIGN KEY ("template_id") REFERENCES "public"."hr_onboarding_templates"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_onboarding_sessions" ADD CONSTRAINT "hr_onboarding_sessions_hr_contact_id_hr_employees_id_fk" FOREIGN KEY ("hr_contact_id") REFERENCES "public"."hr_employees"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_onboarding_sessions" ADD CONSTRAINT "hr_onboarding_sessions_buddy_id_hr_employees_id_fk" FOREIGN KEY ("buddy_id") REFERENCES "public"."hr_employees"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_onboarding_sessions" ADD CONSTRAINT "hr_onboarding_sessions_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_onboarding_task_documents" ADD CONSTRAINT "hr_onboarding_task_documents_task_id_hr_onboarding_tasks_id_fk" FOREIGN KEY ("task_id") REFERENCES "public"."hr_onboarding_tasks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_onboarding_task_documents" ADD CONSTRAINT "hr_onboarding_task_documents_session_id_hr_onboarding_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."hr_onboarding_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_onboarding_task_documents" ADD CONSTRAINT "hr_onboarding_task_documents_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_onboarding_tasks" ADD CONSTRAINT "hr_onboarding_tasks_session_id_hr_onboarding_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."hr_onboarding_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_onboarding_tasks" ADD CONSTRAINT "hr_onboarding_tasks_assigned_to_id_hr_employees_id_fk" FOREIGN KEY ("assigned_to_id") REFERENCES "public"."hr_employees"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_onboarding_tasks" ADD CONSTRAINT "hr_onboarding_tasks_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "hr_onboarding_task_templates_template_id_idx" ON "hr_onboarding_task_templates" USING btree ("template_id");--> statement-breakpoint
CREATE INDEX "hr_onboarding_task_templates_phase_idx" ON "hr_onboarding_task_templates" USING btree ("phase");--> statement-breakpoint
CREATE INDEX "hr_onboarding_task_templates_org_id_idx" ON "hr_onboarding_task_templates" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "hr_onboarding_templates_org_id_idx" ON "hr_onboarding_templates" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "hr_onboarding_templates_department_id_idx" ON "hr_onboarding_templates" USING btree ("department_id");--> statement-breakpoint
CREATE INDEX "hr_onboarding_checklist_items_session_id_idx" ON "hr_onboarding_checklist_items" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "hr_onboarding_checklist_items_org_id_idx" ON "hr_onboarding_checklist_items" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "hr_onboarding_sessions_employee_id_idx" ON "hr_onboarding_sessions" USING btree ("employee_id");--> statement-breakpoint
CREATE INDEX "hr_onboarding_sessions_template_id_idx" ON "hr_onboarding_sessions" USING btree ("template_id");--> statement-breakpoint
CREATE INDEX "hr_onboarding_sessions_status_idx" ON "hr_onboarding_sessions" USING btree ("status");--> statement-breakpoint
CREATE INDEX "hr_onboarding_sessions_org_id_idx" ON "hr_onboarding_sessions" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "hr_onboarding_task_documents_task_id_idx" ON "hr_onboarding_task_documents" USING btree ("task_id");--> statement-breakpoint
CREATE INDEX "hr_onboarding_task_documents_session_id_idx" ON "hr_onboarding_task_documents" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "hr_onboarding_task_documents_org_id_idx" ON "hr_onboarding_task_documents" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "hr_onboarding_tasks_session_id_idx" ON "hr_onboarding_tasks" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "hr_onboarding_tasks_assigned_to_id_idx" ON "hr_onboarding_tasks" USING btree ("assigned_to_id");--> statement-breakpoint
CREATE INDEX "hr_onboarding_tasks_status_idx" ON "hr_onboarding_tasks" USING btree ("status");--> statement-breakpoint
CREATE INDEX "hr_onboarding_tasks_org_id_idx" ON "hr_onboarding_tasks" USING btree ("org_id");