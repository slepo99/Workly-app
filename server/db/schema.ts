import {
  pgTable,
  uuid,
  varchar,
  timestamp,
  unique,
  pgEnum,
  text,
} from "drizzle-orm/pg-core";
import { ROLES } from "../constants/roles";
import { TASK_STATUSES } from "../constants/taskStatuses";
import { PROJECT_STATUSES } from "../constants/projectStatuses";
import { MEETING_STATUSES } from "../constants/meetingStatuses";

export const userRoleEnum = pgEnum(
  "user_role",
  Object.values(ROLES) as [string, ...string[]],
);

export const taskStatusEnum = pgEnum(
  "task_status",
  Object.values(TASK_STATUSES) as [string, ...string[]],
);
export const projectStatusEnum = pgEnum(
  "project_status",
  Object.values(PROJECT_STATUSES) as [string, ...string[]],
);

export const meetingStatusEnum = pgEnum(
  "meeting_status",
  Object.values(MEETING_STATUSES) as [string, ...string[]],
);

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 100 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  passwordHash: varchar("password_hash", { length: 255 }),
  role: userRoleEnum("role").notNull().default(ROLES.WORKER),
  position: varchar("position", { length: 100 }),
  avatar: varchar("avatar", { length: 500 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const projects = pgTable("projects", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: varchar("name", { length: 150 }).notNull(),
  description: varchar("description", { length: 1000 }),
  status: projectStatusEnum("status")
    .notNull()
    .default(PROJECT_STATUSES.ACTIVE),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  image: varchar("image", { length: 500 }),
});

export const projectMembers = pgTable(
  "project_members",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, {
        onDelete: "cascade",
      }),

    projectId: uuid("project_id")
      .notNull()
      .references(() => projects.id, {
        onDelete: "cascade",
      }),

    role: varchar("role", { length: 50 }).notNull(),

    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [unique().on(table.userId, table.projectId)],
);

export const tasks = pgTable("tasks", {
  id: uuid("id").defaultRandom().primaryKey(),
  projectId: uuid("project_id")
    .notNull()
    .references(() => projects.id, {
      onDelete: "cascade",
    }),

  // assigneeId: uuid("assignee_id").references(() => users.id),

  title: varchar("title", { length: 150 }).notNull(),
  description: varchar("description", { length: 1000 }),
  status: taskStatusEnum("status").notNull().default(TASK_STATUSES.PENDING),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  startDate: timestamp("start_date"),
  endDate: timestamp("end_date"),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const taskAssignees = pgTable(
  "task_assignees",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    taskId: uuid("task_id")
      .notNull()
      .references(() => tasks.id, {
        onDelete: "cascade",
      }),

    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, {
        onDelete: "cascade",
      }),

    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [unique().on(table.taskId, table.userId)],
);

export const taskComments = pgTable("task_comments", {
  id: uuid("id").defaultRandom().primaryKey(),

  taskId: uuid("task_id")
    .notNull()
    .references(() => tasks.id, { onDelete: "cascade" }),

  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),

  content: text("content").notNull(),

  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const taskLogs = pgTable("task_logs", {
  id: uuid("id").defaultRandom().primaryKey(),

  taskId: uuid("task_id")
    .notNull()
    .references(() => tasks.id, { onDelete: "cascade" }),

  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),

  action: varchar("action", { length: 100 }).notNull(),

  oldValue: text("old_value"),
  newValue: text("new_value"),

  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const meetings = pgTable("meetings", {
  id: uuid("id").defaultRandom().primaryKey(),

  projectId: uuid("project_id")
    .notNull()
    .references(() => projects.id, {
      onDelete: "cascade",
    }),

  createdBy: uuid("created_by")
    .notNull()
    .references(() => users.id, {
      onDelete: "cascade",
    }),

  title: varchar("title", { length: 150 }).notNull(),
  description: text("description"),
  meetingUrl: varchar("meeting_url", { length: 1000 }),

  startAt: timestamp("start_at").notNull(),
  endAt: timestamp("end_at").notNull(),

  status: meetingStatusEnum("status")
    .notNull()
    .default(MEETING_STATUSES.SCHEDULED),

  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const meetingAssignees = pgTable(
  "meeting_assignees",
  {
    id: uuid("id").defaultRandom().primaryKey(),

    meetingId: uuid("meeting_id")
      .notNull()
      .references(() => meetings.id, {
        onDelete: "cascade",
      }),

    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, {
        onDelete: "cascade",
      }),

    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [unique().on(table.meetingId, table.userId)],
);
