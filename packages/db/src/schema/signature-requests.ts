import {
  pgTable,
  pgEnum,
  uuid,
  varchar,
  text,
  integer,
  timestamp,
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { organizations } from "./organizations";
import { employees } from "./employees";
import { documents } from "./documents";

// Enums
export const signatureRequestStatusEnum = pgEnum("signature_request_status", [
  "draft",
  "pending",
  "completed",
  "cancelled",
  "expired",
]);

export const signatureRecipientStatusEnum = pgEnum(
  "signature_recipient_status",
  ["pending", "signed", "declined", "expired"],
);

// Signature Requests — e-signature workflow
export const signatureRequests = pgTable(
  "hr_signature_requests",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    // Document reference
    documentId: uuid("document_id")
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),

    // Request details
    title: varchar("title", { length: 255 }).notNull(),
    message: text("message"), // Message to recipients

    // Status
    status: signatureRequestStatusEnum("status").notNull().default("draft"),

    // Progress
    totalRecipients: integer("total_recipients").notNull().default(0),
    completedRecipients: integer("completed_recipients").notNull().default(0),

    // Timing
    sentAt: timestamp("sent_at", { withTimezone: true }),
    completedAt: timestamp("completed_at", { withTimezone: true }),
    expiresAt: timestamp("expires_at", { withTimezone: true }),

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
  },
  (table) => [
    index("hr_signature_requests_document_id_idx").on(table.documentId),
    index("hr_signature_requests_status_idx").on(table.status),
    index("hr_signature_requests_org_id_idx").on(table.orgId),
  ],
);

export const signatureRequestsRelations = relations(
  signatureRequests,
  ({ one, many }) => ({
    document: one(documents, {
      fields: [signatureRequests.documentId],
      references: [documents.id],
    }),
    organization: one(organizations, {
      fields: [signatureRequests.orgId],
      references: [organizations.id],
    }),
    recipients: many(signatureRequestRecipients),
  }),
);

// ---------------------------------------------------------------------------
// Signature Request Recipients — individual signers with status
// ---------------------------------------------------------------------------

export const signatureRequestRecipients = pgTable(
  "hr_signature_request_recipients",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    // Request reference
    requestId: uuid("request_id")
      .notNull()
      .references(() => signatureRequests.id, { onDelete: "cascade" }),

    // Signer
    employeeId: uuid("employee_id")
      .notNull()
      .references(() => employees.id, { onDelete: "cascade" }),

    // Status
    status: signatureRecipientStatusEnum("status")
      .notNull()
      .default("pending"),

    // Signing details
    signedAt: timestamp("signed_at", { withTimezone: true }),
    signatureData: text("signature_data"), // Base64 PNG of drawn/typed signature
    signatureType: varchar("signature_type", { length: 20 }), // "drawn" | "typed"
    declinedAt: timestamp("declined_at", { withTimezone: true }),
    declinedReason: text("declined_reason"),

    // Signing context
    ipAddress: varchar("ip_address", { length: 45 }),
    userAgent: text("user_agent"),

    // Order (for sequential signing workflows)
    signOrder: integer("sign_order").notNull().default(0),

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
  },
  (table) => [
    index("hr_sig_recipients_request_id_idx").on(table.requestId),
    index("hr_sig_recipients_employee_id_idx").on(table.employeeId),
    index("hr_sig_recipients_status_idx").on(table.status),
    index("hr_sig_recipients_org_id_idx").on(table.orgId),
  ],
);

export const signatureRequestRecipientsRelations = relations(
  signatureRequestRecipients,
  ({ one }) => ({
    request: one(signatureRequests, {
      fields: [signatureRequestRecipients.requestId],
      references: [signatureRequests.id],
    }),
    employee: one(employees, {
      fields: [signatureRequestRecipients.employeeId],
      references: [employees.id],
    }),
    organization: one(organizations, {
      fields: [signatureRequestRecipients.orgId],
      references: [organizations.id],
    }),
  }),
);
