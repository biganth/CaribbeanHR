import {
  pgTable,
  uuid,
  timestamp,
  index,
  primaryKey,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { roleEnum } from "./auth";
import { organizations } from "./organizations";

// User–Role junction table — a user can have multiple roles per org
export const userRoles = pgTable(
  "user_roles",
  {
    userId: uuid("user_id").notNull(), // FK to auth.users (managed by Supabase)
    role: roleEnum("role").notNull(),
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade" }),

    // Audit
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.role, table.orgId] }),
    index("user_roles_user_id_idx").on(table.userId),
    index("user_roles_org_id_idx").on(table.orgId),
    index("user_roles_role_idx").on(table.role),
  ],
);

export const userRolesRelations = relations(userRoles, ({ one }) => ({
  organization: one(organizations, {
    fields: [userRoles.orgId],
    references: [organizations.id],
  }),
}));
