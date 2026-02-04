import {
  pgTable,
  pgEnum,
  uuid,
  varchar,
  text,
  boolean,
  integer,
  timestamp,
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { organizations } from "./organizations";
import { employees } from "./employees";
import { documentCategories } from "./document-categories";

// Enums
export const documentStatusEnum = pgEnum("document_status", [
  "draft",
  "active",
  "archived",
  "expired",
]);

// Documents — core document records with metadata, versioning, status
export const documents = pgTable(
  "hr_documents",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    // Content & metadata
    title: varchar("title", { length: 255 }).notNull(),
    description: text("description"),
    fileName: varchar("file_name", { length: 255 }).notNull(),
    fileType: varchar("file_type", { length: 100 }).notNull(),
    fileSize: integer("file_size").notNull(), // bytes
    storagePath: text("storage_path").notNull(), // Supabase Storage path
    mimeType: varchar("mime_type", { length: 255 }),

    // Categorization
    categoryId: uuid("category_id").references(() => documentCategories.id, {
      onDelete: "set null",
    }),
    tags: text("tags").array(),

    // Ownership
    ownerEmployeeId: uuid("owner_employee_id").references(() => employees.id, {
      onDelete: "set null",
    }),

    // Status
    status: documentStatusEnum("status").notNull().default("draft"),

    // Versioning (linear: parent_document_id points to previous version)
    parentDocumentId: uuid("parent_document_id"),
    versionNumber: integer("version_number").notNull().default(1),
    isLatestVersion: boolean("is_latest_version").notNull().default(true),

    // Expiration
    expiresAt: timestamp("expires_at", { withTimezone: true }),

    // Template reference (if generated from a template)
    templateId: uuid("template_id"),

    // Multi-tenancy
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id),

    // Audit
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
    createdBy: uuid("created_by"),
    updatedBy: uuid("updated_by"),
  },
  (table) => [
    index("hr_documents_category_id_idx").on(table.categoryId),
    index("hr_documents_owner_employee_id_idx").on(table.ownerEmployeeId),
    index("hr_documents_status_idx").on(table.status),
    index("hr_documents_parent_document_id_idx").on(table.parentDocumentId),
    index("hr_documents_template_id_idx").on(table.templateId),
    index("hr_documents_expires_at_idx").on(table.expiresAt),
    index("hr_documents_org_id_idx").on(table.orgId),
  ],
);

// Self-referencing FK for versioning handled via relations
export const documentsRelations = relations(documents, ({ one, many }) => ({
  category: one(documentCategories, {
    fields: [documents.categoryId],
    references: [documentCategories.id],
  }),
  ownerEmployee: one(employees, {
    fields: [documents.ownerEmployeeId],
    references: [employees.id],
  }),
  parentDocument: one(documents, {
    fields: [documents.parentDocumentId],
    references: [documents.id],
    relationName: "documentVersions",
  }),
  versions: many(documents, {
    relationName: "documentVersions",
  }),
  organization: one(organizations, {
    fields: [documents.orgId],
    references: [organizations.id],
  }),
  accessEntries: many(documentAccess),
  accessLogs: many(documentAccessLog),
  acknowledgments: many(documentAcknowledgments),
}));

// ---------------------------------------------------------------------------
// Document Access — fine-grained access control per document
// ---------------------------------------------------------------------------

export const documentAccessTypeEnum = pgEnum("document_access_type", [
  "view",
  "download",
  "edit",
  "manage",
]);

export const documentAccessGranteeTypeEnum = pgEnum(
  "document_access_grantee_type",
  ["employee", "department", "role"],
);

export const documentAccess = pgTable(
  "hr_document_access",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    // Document reference
    documentId: uuid("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),

    // Grantee (polymorphic: employee, department, or role)
    granteeType: documentAccessGranteeTypeEnum("grantee_type").notNull(),
    granteeEmployeeId: uuid("grantee_employee_id").references(
      () => employees.id,
      { onDelete: "cascade" },
    ),
    granteeDepartmentId: uuid("grantee_department_id"),
    granteeRole: varchar("grantee_role", { length: 50 }),

    // Access level
    accessType: documentAccessTypeEnum("access_type")
      .notNull()
      .default("view"),

    // Validity
    expiresAt: timestamp("expires_at", { withTimezone: true }),

    // Multi-tenancy
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id),

    // Audit
    grantedAt: timestamp("granted_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    grantedBy: uuid("granted_by"),
  },
  (table) => [
    index("hr_document_access_document_id_idx").on(table.documentId),
    index("hr_document_access_grantee_employee_id_idx").on(
      table.granteeEmployeeId,
    ),
    index("hr_document_access_org_id_idx").on(table.orgId),
  ],
);

export const documentAccessRelations = relations(
  documentAccess,
  ({ one }) => ({
    document: one(documents, {
      fields: [documentAccess.documentId],
      references: [documents.id],
    }),
    granteeEmployee: one(employees, {
      fields: [documentAccess.granteeEmployeeId],
      references: [employees.id],
    }),
    organization: one(organizations, {
      fields: [documentAccess.orgId],
      references: [organizations.id],
    }),
  }),
);

// ---------------------------------------------------------------------------
// Document Access Log — audit trail of who viewed/downloaded what
// ---------------------------------------------------------------------------

export const documentAccessActionEnum = pgEnum("document_access_action", [
  "viewed",
  "downloaded",
  "printed",
  "shared",
]);

export const documentAccessLog = pgTable(
  "hr_document_access_log",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    // References
    documentId: uuid("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    employeeId: uuid("employee_id")
      .notNull()
      .references(() => employees.id, { onDelete: "cascade" }),

    // Action
    action: documentAccessActionEnum("action").notNull(),
    ipAddress: varchar("ip_address", { length: 45 }),
    userAgent: text("user_agent"),

    // Multi-tenancy
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id),

    // Timestamp
    accessedAt: timestamp("accessed_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("hr_document_access_log_document_id_idx").on(table.documentId),
    index("hr_document_access_log_employee_id_idx").on(table.employeeId),
    index("hr_document_access_log_accessed_at_idx").on(table.accessedAt),
    index("hr_document_access_log_org_id_idx").on(table.orgId),
  ],
);

export const documentAccessLogRelations = relations(
  documentAccessLog,
  ({ one }) => ({
    document: one(documents, {
      fields: [documentAccessLog.documentId],
      references: [documents.id],
    }),
    employee: one(employees, {
      fields: [documentAccessLog.employeeId],
      references: [employees.id],
    }),
    organization: one(organizations, {
      fields: [documentAccessLog.orgId],
      references: [organizations.id],
    }),
  }),
);

// ---------------------------------------------------------------------------
// Document Acknowledgments — employee acknowledgment of documents
// ---------------------------------------------------------------------------

export const documentAcknowledgments = pgTable(
  "hr_document_acknowledgments",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    // References
    documentId: uuid("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    employeeId: uuid("employee_id")
      .notNull()
      .references(() => employees.id, { onDelete: "cascade" }),

    // Acknowledgment details
    acknowledgedAt: timestamp("acknowledged_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
    ipAddress: varchar("ip_address", { length: 45 }),
    notes: text("notes"),

    // Multi-tenancy
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id),
  },
  (table) => [
    index("hr_document_ack_document_id_idx").on(table.documentId),
    index("hr_document_ack_employee_id_idx").on(table.employeeId),
    index("hr_document_ack_org_id_idx").on(table.orgId),
  ],
);

export const documentAcknowledgmentsRelations = relations(
  documentAcknowledgments,
  ({ one }) => ({
    document: one(documents, {
      fields: [documentAcknowledgments.documentId],
      references: [documents.id],
    }),
    employee: one(employees, {
      fields: [documentAcknowledgments.employeeId],
      references: [employees.id],
    }),
    organization: one(organizations, {
      fields: [documentAcknowledgments.orgId],
      references: [organizations.id],
    }),
  }),
);
