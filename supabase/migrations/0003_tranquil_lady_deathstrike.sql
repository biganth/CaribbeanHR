CREATE TYPE "public"."notification_priority" AS ENUM('low', 'normal', 'high', 'urgent');--> statement-breakpoint
CREATE TYPE "public"."self_service_action_type" AS ENUM('profile_view', 'profile_update', 'photo_upload', 'document_view', 'document_download', 'time_off_request', 'time_off_cancel', 'directory_search', 'org_chart_view', 'password_change', 'mfa_setup', 'mfa_disable', 'notification_read', 'settings_update');--> statement-breakpoint
CREATE TYPE "public"."profile_change_status" AS ENUM('pending', 'approved', 'denied', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."notification_frequency" AS ENUM('immediate', 'daily_digest', 'weekly_digest', 'never');--> statement-breakpoint
CREATE TYPE "public"."announcement_priority" AS ENUM('low', 'normal', 'high', 'critical');--> statement-breakpoint
CREATE TYPE "public"."announcement_status" AS ENUM('draft', 'published', 'archived');--> statement-breakpoint
CREATE TYPE "public"."announcement_target" AS ENUM('all', 'department', 'location', 'specific');--> statement-breakpoint
CREATE TYPE "public"."resource_category" AS ENUM('policy', 'benefit', 'form', 'training', 'tool', 'contact', 'other');--> statement-breakpoint
CREATE TYPE "public"."resource_visibility" AS ENUM('all', 'department', 'role');--> statement-breakpoint
ALTER TYPE "public"."notification_type" ADD VALUE 'profile_update_approved' BEFORE 'general';--> statement-breakpoint
ALTER TYPE "public"."notification_type" ADD VALUE 'profile_update_denied' BEFORE 'general';--> statement-breakpoint
ALTER TYPE "public"."notification_type" ADD VALUE 'announcement' BEFORE 'general';--> statement-breakpoint
ALTER TYPE "public"."notification_type" ADD VALUE 'document_shared' BEFORE 'general';--> statement-breakpoint
ALTER TYPE "public"."notification_type" ADD VALUE 'birthday' BEFORE 'general';--> statement-breakpoint
ALTER TYPE "public"."notification_type" ADD VALUE 'work_anniversary' BEFORE 'general';--> statement-breakpoint
ALTER TYPE "public"."notification_type" ADD VALUE 'approval_needed' BEFORE 'general';--> statement-breakpoint
ALTER TYPE "public"."notification_type" ADD VALUE 'system' BEFORE 'general';--> statement-breakpoint
ALTER TYPE "public"."notification_type" ADD VALUE 'reminder' BEFORE 'general';--> statement-breakpoint
CREATE TABLE "hr_self_service_actions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"employee_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"action_type" "self_service_action_type" NOT NULL,
	"entity_type" varchar(100),
	"entity_id" uuid,
	"changes" jsonb,
	"ip_address" varchar(45),
	"user_agent" text,
	"org_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "hr_profile_change_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"employee_id" uuid NOT NULL,
	"field_name" varchar(100) NOT NULL,
	"current_value" text,
	"requested_value" text,
	"status" "profile_change_status" DEFAULT 'pending' NOT NULL,
	"reviewed_by" uuid,
	"reviewed_at" timestamp with time zone,
	"reviewer_notes" text,
	"reason" text,
	"org_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "hr_notification_preferences" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"notification_type" varchar(100) NOT NULL,
	"in_app" boolean DEFAULT true NOT NULL,
	"email" boolean DEFAULT true NOT NULL,
	"push" boolean DEFAULT false NOT NULL,
	"frequency" "notification_frequency" DEFAULT 'immediate' NOT NULL,
	"org_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hr_notification_preferences_user_type_unique" UNIQUE("user_id","notification_type")
);
--> statement-breakpoint
CREATE TABLE "hr_announcement_acknowledgments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"announcement_id" uuid NOT NULL,
	"employee_id" uuid NOT NULL,
	"acknowledged_at" timestamp with time zone DEFAULT now() NOT NULL,
	"org_id" uuid NOT NULL,
	CONSTRAINT "hr_announcement_ack_unique" UNIQUE("announcement_id","employee_id")
);
--> statement-breakpoint
CREATE TABLE "hr_announcements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" varchar(255) NOT NULL,
	"content" text NOT NULL,
	"target_audience" "announcement_target" DEFAULT 'all' NOT NULL,
	"target_department_ids" uuid[],
	"target_location_ids" uuid[],
	"target_employee_ids" uuid[],
	"priority" "announcement_priority" DEFAULT 'normal' NOT NULL,
	"is_pinned" boolean DEFAULT false NOT NULL,
	"show_on_dashboard" boolean DEFAULT true NOT NULL,
	"publish_at" timestamp with time zone DEFAULT now() NOT NULL,
	"expires_at" timestamp with time zone,
	"status" "announcement_status" DEFAULT 'draft' NOT NULL,
	"requires_acknowledgment" boolean DEFAULT false NOT NULL,
	"org_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"published_by" uuid
);
--> statement-breakpoint
CREATE TABLE "hr_directory_privacy" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"employee_id" uuid NOT NULL,
	"show_personal_email" boolean DEFAULT false NOT NULL,
	"show_personal_phone" boolean DEFAULT false NOT NULL,
	"show_mobile_phone" boolean DEFAULT true NOT NULL,
	"show_birthday" boolean DEFAULT true NOT NULL,
	"show_work_anniversary" boolean DEFAULT true NOT NULL,
	"org_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "hr_directory_privacy_employee_id_unique" UNIQUE("employee_id")
);
--> statement-breakpoint
CREATE TABLE "hr_company_resources" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" varchar(255) NOT NULL,
	"description" text,
	"url" text,
	"category" "resource_category" NOT NULL,
	"icon" varchar(100),
	"visibility" "resource_visibility" DEFAULT 'all' NOT NULL,
	"visible_to_departments" uuid[],
	"visible_to_roles" text[],
	"display_order" integer DEFAULT 0 NOT NULL,
	"is_featured" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"org_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
DROP INDEX "hr_notifications_is_read_idx";--> statement-breakpoint
ALTER TABLE "hr_notifications" ADD COLUMN "priority" "notification_priority" DEFAULT 'normal' NOT NULL;--> statement-breakpoint
ALTER TABLE "hr_notifications" ADD COLUMN "is_archived" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "hr_notifications" ADD COLUMN "email_sent" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "hr_notifications" ADD COLUMN "email_sent_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "hr_notifications" ADD COLUMN "push_sent" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "hr_notifications" ADD COLUMN "push_sent_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "hr_notifications" ADD COLUMN "expires_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "hr_self_service_actions" ADD CONSTRAINT "hr_self_service_actions_employee_id_hr_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."hr_employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_self_service_actions" ADD CONSTRAINT "hr_self_service_actions_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_profile_change_requests" ADD CONSTRAINT "hr_profile_change_requests_employee_id_hr_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."hr_employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_profile_change_requests" ADD CONSTRAINT "hr_profile_change_requests_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_notification_preferences" ADD CONSTRAINT "hr_notification_preferences_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_announcement_acknowledgments" ADD CONSTRAINT "hr_announcement_acknowledgments_announcement_id_hr_announcements_id_fk" FOREIGN KEY ("announcement_id") REFERENCES "public"."hr_announcements"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_announcement_acknowledgments" ADD CONSTRAINT "hr_announcement_acknowledgments_employee_id_hr_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."hr_employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_announcement_acknowledgments" ADD CONSTRAINT "hr_announcement_acknowledgments_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_announcements" ADD CONSTRAINT "hr_announcements_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_directory_privacy" ADD CONSTRAINT "hr_directory_privacy_employee_id_hr_employees_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."hr_employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_directory_privacy" ADD CONSTRAINT "hr_directory_privacy_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hr_company_resources" ADD CONSTRAINT "hr_company_resources_org_id_organizations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "hr_self_service_actions_employee_id_idx" ON "hr_self_service_actions" USING btree ("employee_id");--> statement-breakpoint
CREATE INDEX "hr_self_service_actions_action_type_idx" ON "hr_self_service_actions" USING btree ("action_type");--> statement-breakpoint
CREATE INDEX "hr_self_service_actions_created_at_idx" ON "hr_self_service_actions" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "hr_self_service_actions_org_id_idx" ON "hr_self_service_actions" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "hr_profile_change_requests_employee_id_idx" ON "hr_profile_change_requests" USING btree ("employee_id");--> statement-breakpoint
CREATE INDEX "hr_profile_change_requests_status_idx" ON "hr_profile_change_requests" USING btree ("status");--> statement-breakpoint
CREATE INDEX "hr_profile_change_requests_org_id_idx" ON "hr_profile_change_requests" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "hr_notification_preferences_user_id_idx" ON "hr_notification_preferences" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "hr_notification_preferences_org_id_idx" ON "hr_notification_preferences" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "hr_announcement_ack_announcement_id_idx" ON "hr_announcement_acknowledgments" USING btree ("announcement_id");--> statement-breakpoint
CREATE INDEX "hr_announcement_ack_org_id_idx" ON "hr_announcement_acknowledgments" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "hr_announcements_status_idx" ON "hr_announcements" USING btree ("status");--> statement-breakpoint
CREATE INDEX "hr_announcements_publish_at_idx" ON "hr_announcements" USING btree ("publish_at");--> statement-breakpoint
CREATE INDEX "hr_announcements_org_id_idx" ON "hr_announcements" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "hr_directory_privacy_org_id_idx" ON "hr_directory_privacy" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "hr_company_resources_category_idx" ON "hr_company_resources" USING btree ("category");--> statement-breakpoint
CREATE INDEX "hr_company_resources_org_id_idx" ON "hr_company_resources" USING btree ("org_id");--> statement-breakpoint
CREATE INDEX "hr_notifications_unread_idx" ON "hr_notifications" USING btree ("recipient_id","is_read");--> statement-breakpoint
CREATE INDEX "hr_notifications_type_idx" ON "hr_notifications" USING btree ("notification_type");