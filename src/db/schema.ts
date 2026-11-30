import { sql } from "drizzle-orm";
import { pgTable, pgEnum, uuid, text, integer, timestamp, unique, check, uniqueIndex } from "drizzle-orm/pg-core";

export const activityType = pgEnum("activity_type", ["opleiding", "teamevent"]);
export type ActivityType = (typeof activityType.enumValues)[number];

export const activities = pgTable(
  "activities",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    title: text("title").notNull(),
    description: text("description").notNull(),
    type: activityType("type").notNull(),
    location: text("location").notNull(),
    startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
    maxParticipants: integer("max_participants").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [check("max_participants_positive", sql`${t.maxParticipants} > 0`)]
);

export const employees = pgTable(
  "employees",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    firstName: text("first_name").notNull(),
    lastName: text("last_name").notNull(),
    email: text("email").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("employees_email_lower_unique").on(sql`lower(${t.email})`)]
);

export const registrations = pgTable(
  "registrations",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    activityId: uuid("activity_id").notNull().references(() => activities.id, { onDelete: "restrict" }),
    employeeId: uuid("employee_id").notNull().references(() => employees.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique("registrations_activity_employee_unique").on(t.activityId, t.employeeId)]
);