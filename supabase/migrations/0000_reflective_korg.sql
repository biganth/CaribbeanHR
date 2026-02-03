CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE "organizations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(255) NOT NULL,
	"slug" varchar(100) NOT NULL,
	"domain" varchar(255),
	"logo_url" text,
	"address_line_1" varchar(255),
	"address_line_2" varchar(255),
	"city" varchar(100),
	"state_province" varchar(100),
	"country" varchar(100) DEFAULT 'Barbados',
	"postal_code" varchar(20),
	"phone" varchar(50),
	"email" varchar(255),
	"timezone" varchar(100) DEFAULT 'America/Barbados' NOT NULL,
	"currency" varchar(3) DEFAULT 'BBD' NOT NULL,
	"settings" jsonb DEFAULT '{}'::jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_by" uuid,
	"updated_by" uuid,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "organizations_slug_unique" UNIQUE("slug")
);
