import { sql } from "drizzle-orm";
import { db } from "~~/server/db";

export async function resetDatabase() {
  await db.execute(sql`
    TRUNCATE TABLE
      meeting_assignees,
      meetings,
      task_logs,
      task_comments,
      task_assignees,
      tasks,
      project_members,
      projects,
      users
    RESTART IDENTITY CASCADE
  `);
}
