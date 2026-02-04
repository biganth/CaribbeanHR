CREATE TYPE "public"."document_category_visibility" AS ENUM('all_employees', 'managers', 'hr_only', 'admin_only');--> statement-breakpoint
CREATE TYPE "public"."document_access_action" AS ENUM('viewed', 'downloaded', 'printed', 'shared');--> statement-breakpoint
CREATE TYPE "public"."document_access_grantee_type" AS ENUM('employee', 'department', 'role');--> statement-breakpoint
CREATE TYPE "public"."document_access_type" AS ENUM('view', 'download', 'edit', 'manage');--> statement-breakpoint
CREATE TYPE "public"."document_status" AS ENUM('draft', 'active', 'archived', 'expired');--> statement-breakpoint
CREATE TYPE "public"."document_template_status" AS ENUM('draft', 'active', 'archived');--> statement-breakpoint
CREATE TYPE "public"."signature_recipient_status" AS ENUM('pending', 'signed', 'declined', 'expired');--> statement-breakpoint
CREATE TYPE "public"."signature_request_status" AS ENUM('draft', 'pending', 'completed', 'cancelled', 'expired');--> statement-breakpoint
CREATE TYPE "public"."expiration_alert_status" AS ENUM('active', 'sent', 'dismissed');--> statement-breakpoint
CREATE TABLE "hr_document_categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(255) NOT NULL,
	"description" text,
	"slug" varchar(255) NOT NULL,
	"parent_id" uuid,
	"visibility" "document_category_visibility" DEFAULT 'all_employees' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"icon" varchar(100),
	"is_active" boolean DEFAULT true NOT NULL,
	"org_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	CONSTRAINT "hr_document_categories_org_slug_unique" UNIQUE("org_id","slug")
);
--> statement-breakpoint
CREATE TABLE "hr_document_access" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"document_id" uuid NOT NULL,
	"grantee_type" "document_access_grantee_type" NOT NULL,
	"grantee_employee_id" uuid,
	"grantee_department_id" uuid,
	"grantee_role" varchar(50),
	"access_type" "document_access_type" DEFAULT 'view' NOT NULL,
	"expires_at" timestamp with time zone,
	"org_id" uuid NOT NULL,
	"granted_at" timestamp with time zone DEFAULT now() NOT NULL,
	"granted_by" uuid
);
--> statement-breakpoint
CREATE TABLE "hr_document_access_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"document_id" uuid NOT NULL,
	"employee_id" uuid NOT NULL,
	"action" "document_access_action" NOT NULL,
	"ip_address" varchar(45),
	"user_agent" text,
	"org_id" uuid NOT NULL,
	"accessed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "hr_document_acknowledgments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"document_id" uuid NOT NULL,
	"employee_id" uuid NOT NULL,
	"acknowledged_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ip_address" varchar(45),
	"notes" text,
	"org_id" uuid NOT NULL
);
--> statement-breakpoint
CREATE TABLE "hr_documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" varchar(255) NOT NULL,
	"description" text,
	"file_name" varchar(255) NOT NULL,
	"file_type" varchar(100) NOT NULL,
	"file_size" integer NOT NULL,
	"storage_path" text NOT NULL,
	"mime_type" varchar(255),
	"category_id" uuid,
	"tags" text[],
	"owner_employee_id" uuid,
	"status" "document_status" DEFAULT 'draft' NOT NULL,
	"parent_document_id" uuid,
	"version_number" integer DEFAULT 1 NOT NULL,
	"is_latest_version" boolean DEFAULT true NOT NULL,
	"expires_at" timestamp with time zone,
	"template_id" uuid,
	"org_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid
);
--> statement-breakpoint
CREATE TABLE "hr_document_templates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(255) NOT NULL,
	"description" text,
	"content" text NOT NULL,
	"placeholders" jsonb,
	"category_id" uuid,
	"status" "document_template_status" DEFAULT 'draft' NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"org_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	CONSTRAINT "hr_document_templates_org_name_unique" UNIQUE("org_id","name")
);
--> statement-breakpoint
CREATE TABLE "hr_signature_request_recipients" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"request_id" uuid NOT NULL,
	"employee_id" uuid NOT NULL,
	"status" "signature_recipient_status" DEFAULT 'pending' NOT NULL,
	"signed_at" timestamp with time zone,
	"signature_data" text,
	"signature_type" varchar(20),
	"declined_at" timestamp with time zone,
	"declined_reason" text,
	"ip_address" varchar(45),
	"user_agent" text,
	"sign_order" integer DEFAULT 0 NOT NULL,
	"org_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "hr_signature_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"document_id" uuid NOT NULL,
	"title" varchar(255) NOT NULL,
	"message" text,
	"status" "signature_request_status" DEFAULT 'draft' NOT NULL,
	"total_recipients" integer DEFAULT 0 NOT NULL,
	"completed_recipients" integer DEFAULT 0 NOT NULL,
	"sent_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"expires_at" timestamp with time zone,
	"org_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid
);
--> statement-breakpoint
CREATE TABLE "hr_document_expiration_alerts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"document_id" uuid NOT NULL,
	"alert_days_before" integer DEFAULT 30 NOT NULL,
	"is_recurring" boolean DEFAULT false NOT NULL,
	"status" "expiration_alert_status" DEFAULT 'active' NOT NULL,
	"last_alert_sent_at" timestamp with time zone,
	"next_alert_at" timestamp with time zone,
	"alert_count" integer DEFAULT 0 NOT NULL,
	"org_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid
);
--> statement-breakpoint
ALTER TABLE "hr_document_categories" ADD CONSTRAINT "hr_document_categories_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_document_access" ADD CONSTRAINT "hr_document_access_document_id_hr_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."hr_documents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_document_access" ADD CONSTRAINT "hr_document_access_grantee_employee_id_hr_employees_id_fk" FOREIGN KEY ("grantee_employee_id") REFERENCES "public"."hr_employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_document_access" ADD CONSTRAINT "hr_document_access_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_document_access_log" ADD CONSTRAINT "hr_document_access_log_document_id_hr_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."hr_documents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_document_access_log" ADD CONSTRAINT "hr_document_access_log_employee_id_hr_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."hr_employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_document_access_log" ADD CONSTRAINT "hr_document_access_log_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_document_acknowledgments" ADD CONSTRAINT "hr_document_acknowledgments_document_id_hr_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."hr_documents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_document_acknowledgments" ADD CONSTRAINT "hr_document_acknowledgments_employee_id_hr_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."hr_employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_document_acknowledgments" ADD CONSTRAINT "hr_document_acknowledgments_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_documents" ADD CONSTRAINT "hr_documents_category_id_hr_document_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."hr_document_categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_documents" ADD CONSTRAINT "hr_documents_owner_employee_id_hr_employees_id_fk" FOREIGN KEY ("owner_employee_id") REFERENCES "public"."hr_employees"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_documents" ADD CONSTRAINT "hr_documents_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_document_templates" ADD CONSTRAINT "hr_document_templates_category_id_hr_document_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."hr_document_categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_document_templates" ADD CONSTRAINT "hr_document_templates_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_signature_request_recipients" ADD CONSTRAINT "hr_signature_request_recipients_request_id_hr_signature_requests_id_fk" FOREIGN KEY ("request_id") REFERENCES "public"."hr_signature_requests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_signature_request_recipients" ADD CONSTRAINT "hr_signature_request_recipients_employee_id_hr_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."hr_employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_signature_request_recipients" ADD CONSTRAINT "hr_signature_request_recipients_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_signature_requests" ADD CONSTRAINT "hr_signature_requests_document_id_hr_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."hr_documents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_signature_requests" ADD CONSTRAINT "hr_signature_requests_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_document_expiration_alerts" ADD CONSTRAINT "hr_document_expiration_alerts_document_id_hr_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."hr_documents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_document_expiration_alerts" ADD CONSTRAINT "hr_document_expiration_alerts_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "hr_document_categories_parent_id_idx" ON "hr_document_categories" USING btree ("parent_id");--> statement-breakpoint
CREATE INDEX "hr_document_categories_org_id_idx" ON "hr_document_categories" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "hr_document_access_document_id_idx" ON "hr_document_access" USING btree ("document_id");--> statement-breakpoint
CREATE INDEX "hr_document_access_grantee_employee_id_idx" ON "hr_document_access" USING btree ("grantee_employee_id");--> statement-breakpoint
CREATE INDEX "hr_document_access_org_id_idx" ON "hr_document_access" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "hr_document_access_log_document_id_idx" ON "hr_document_access_log" USING btree ("document_id");--> statement-breakpoint
CREATE INDEX "hr_document_access_log_employee_id_idx" ON "hr_document_access_log" USING btree ("employee_id");--> statement-breakpoint
CREATE INDEX "hr_document_access_log_accessed_at_idx" ON "hr_document_access_log" USING btree ("accessed_at");--> statement-breakpoint
CREATE INDEX "hr_document_access_log_org_id_idx" ON "hr_document_access_log" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "hr_document_ack_document_id_idx" ON "hr_document_acknowledgments" USING btree ("document_id");--> statement-breakpoint
CREATE INDEX "hr_document_ack_employee_id_idx" ON "hr_document_acknowledgments" USING btree ("employee_id");--> statement-breakpoint
CREATE INDEX "hr_document_ack_org_id_idx" ON "hr_document_acknowledgments" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "hr_documents_category_id_idx" ON "hr_documents" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "hr_documents_owner_employee_id_idx" ON "hr_documents" USING btree ("owner_employee_id");--> statement-breakpoint
CREATE INDEX "hr_documents_status_idx" ON "hr_documents" USING btree ("status");--> statement-breakpoint
CREATE INDEX "hr_documents_parent_document_id_idx" ON "hr_documents" USING btree ("parent_document_id");--> statement-breakpoint
CREATE INDEX "hr_documents_template_id_idx" ON "hr_documents" USING btree ("template_id");--> statement-breakpoint
CREATE INDEX "hr_documents_expires_at_idx" ON "hr_documents" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "hr_documents_org_id_idx" ON "hr_documents" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "hr_document_templates_category_id_idx" ON "hr_document_templates" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "hr_document_templates_status_idx" ON "hr_document_templates" USING btree ("status");--> statement-breakpoint
CREATE INDEX "hr_document_templates_org_id_idx" ON "hr_document_templates" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "hr_sig_recipients_request_id_idx" ON "hr_signature_request_recipients" USING btree ("request_id");--> statement-breakpoint
CREATE INDEX "hr_sig_recipients_employee_id_idx" ON "hr_signature_request_recipients" USING btree ("employee_id");--> statement-breakpoint
CREATE INDEX "hr_sig_recipients_status_idx" ON "hr_signature_request_recipients" USING btree ("status");--> statement-breakpoint
CREATE INDEX "hr_sig_recipients_org_id_idx" ON "hr_signature_request_recipients" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "hr_signature_requests_document_id_idx" ON "hr_signature_requests" USING btree ("document_id");--> statement-breakpoint
CREATE INDEX "hr_signature_requests_status_idx" ON "hr_signature_requests" USING btree ("status");--> statement-breakpoint
CREATE INDEX "hr_signature_requests_org_id_idx" ON "hr_signature_requests" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "hr_doc_expiration_alerts_document_id_idx" ON "hr_document_expiration_alerts" USING btree ("document_id");--> statement-breakpoint
CREATE INDEX "hr_doc_expiration_alerts_status_idx" ON "hr_document_expiration_alerts" USING btree ("status");--> statement-breakpoint
CREATE INDEX "hr_doc_expiration_alerts_next_alert_at_idx" ON "hr_document_expiration_alerts" USING btree ("next_alert_at");--> statement-breakpoint
CREATE INDEX "hr_doc_expiration_alerts_org_id_idx" ON "hr_document_expiration_alerts" USING btree ("org_id");