import { and, eq, inArray } from "drizzle-orm";
import { db } from "~~/server/db";
import {
  meetings,
  meetingAssignees,
  projects,
  projectMembers,
} from "~~/server/db/schema";
import { getProjectAccessCondition } from "~~/server/policies/project.policy";
import type { Role } from "~~/server/constants/roles";
import type { CreateMeetingData } from "~~/server/validation/meetings.schema";

export async function createMeeting(
  userId: string,
  role: Role,
  data: CreateMeetingData,
) {
  const accessCondition = getProjectAccessCondition(userId, role);

  const [project] = await db
    .select({ id: projects.id })
    .from(projects)
    .where(and(eq(projects.id, data.projectId), accessCondition));

  if (!project) {
    throw createError({
      statusCode: 404,
      statusMessage: "Project not found",
    });
  }

  const assigneeIds = [...new Set(data.assigneeIds ?? [])];

  if (assigneeIds.length) {
    const members = await db
      .select({ userId: projectMembers.userId })
      .from(projectMembers)
      .where(
        and(
          eq(projectMembers.projectId, data.projectId),
          inArray(projectMembers.userId, assigneeIds),
        ),
      );

    if (members.length !== assigneeIds.length) {
      throw createError({
        statusCode: 400,
        statusMessage: "All participants must be project members",
      });
    }
  }

  const [meeting] = await db.transaction(async (tx) => {
    const [createdMeeting] = await tx
      .insert(meetings)
      .values({
        projectId: data.projectId,
        createdBy: userId,
        title: data.title,
        description: data.description,
        meetingUrl: data.meetingUrl,
        startAt: data.startAt,
        endAt: data.endAt,
      })
      .returning();

    if (!createdMeeting) {
      throw createError({
        statusCode: 500,
        statusMessage: "Failed to create meeting",
      });
    }

    await tx.insert(meetingAssignees).values(
      [...new Set([userId, ...assigneeIds])].map((id) => ({
        meetingId: createdMeeting.id,
        userId: id,
      })),
    );

    return [createdMeeting];
  });

  return meeting;
}