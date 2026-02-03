import {
  pgTable,
  uuid,
  date,
  boolean,
  index,
  unique,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { organizations } from "./organizations";
import { employees } from "./employees";
import { timeOffRequests, dayPortionEnum } from "./time-off-requests";
import { timeOffPolicies } from "./time-off-policies";
import { publicHolidays } from "./public-holidays";

// Time Off Calendar — denormalized one-row-per-date entries for "who's out" views
export const timeOffCalendar = pgTable(
  "hr_time_off_calendar",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    // References
    employeeId: uuid("employee_id")
      .notNull()
      .references(() => employees.id, { onDelete: "cascade" }),
    requestId: uuid("request_id").references(() => timeOffRequests.id, {
      onDelete: "cascade",
    }),
    policyId: uuid("policy_id").references(() => timeOffPolicies.id),
    publicHolidayId: uuid("public_holiday_id").references(
      () => publicHolidays.id,
    ),

    // Calendar entry
    date: date("date").notNull(),
    dayPortion: dayPortionEnum("day_portion").notNull().default("full"),
    isPublicHoliday: boolean("is_public_holiday").notNull().default(false),

    // Multi-tenancy
    orgId: uuid("org_id")
      .notNull()
      .references(() => organizations.id),
  },
  (table) => [
    index("hr_time_off_calendar_date_idx").on(table.date),
    index("hr_time_off_calendar_employee_id_idx").on(table.employeeId),
    index("hr_time_off_calendar_org_id_idx").on(table.orgId),
    unique("hr_time_off_calendar_employee_date_portion_unique").on(
      table.employeeId,
      table.date,
      table.dayPortion,
    ),
  ],
);

export const timeOffCalendarRelations = relations(
  timeOffCalendar,
  ({ one }) => ({
    employee: one(employees, {
      fields: [timeOffCalendar.employeeId],
      references: [employees.id],
    }),
    request: one(timeOffRequests, {
      fields: [timeOffCalendar.requestId],
      references: [timeOffRequests.id],
    }),
    policy: one(timeOffPolicies, {
      fields: [timeOffCalendar.policyId],
      references: [timeOffPolicies.id],
    }),
    publicHoliday: one(publicHolidays, {
      fields: [timeOffCalendar.publicHolidayId],
      references: [publicHolidays.id],
    }),
    organization: one(organizations, {
      fields: [timeOffCalendar.orgId],
      references: [organizations.id],
    }),
  }),
);
