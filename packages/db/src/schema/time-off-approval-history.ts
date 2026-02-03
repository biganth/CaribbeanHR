import {
  pgTable,
  pgEnum,
  uuid,
  text,
  timestamp,
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { timeOffRequests } from "./time-off-requests";

export const approvalActionEnum = pgEnum("approval_action", [
  "submitted",
  "approved",
  "denied",
  "cancelled",
  "withdrawn",
  "escalated",
  "delegated",
]);

export const timeOffApprovalHistory = pgTable(
  "hr_time_off_approval_history",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    // Reference
    requestId: uuid("request_id")
      .notNull()
      .references(() => timeOffRequests.id, { onDelete: "cascade" }),

    // Action details
    action: approvalActionEnum("action").notNull(),
    actorId: uuid("actor_id").notNull(),
    notes: text("notes"),

    // Audit
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("hr_time_off_approval_history_request_id_idx").on(table.requestId),
  ],
);

export const timeOffApprovalHistoryRelations = relations(
  timeOffApprovalHistory,
  ({ one }) => ({
    request: one(timeOffRequests, {
      fields: [timeOffApprovalHistory.requestId],
      references: [timeOffRequests.id],
    }),
  }),
);
