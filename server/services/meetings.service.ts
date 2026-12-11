import { and, count, desc, eq, exists, inArray, or } from "drizzle-orm";
import { db } from "~~/server/db";
import {
  meetings,
  meetingAssignees,
  projects,
  projectMembers,
  users,
} from "~~/server/db/schema";

import { getProjectAccessCondition } from "~~/server/policies/project.policy";
import type { Role } from "~~/server/constants/roles";
import { ROLES } from "~~/server/constants/roles";
import type {
  CreateMeetingData,
  UpdateMeetingData,
} from "~~/server/validation/meetings.schema";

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

export async function getMeetings(userId: string, page: number, limit: number) {
  const offset = (page - 1) * limit;

  const accessCondition = or(
    eq(meetings.createdBy, userId),
    exists(
      db
        .select({ id: meetingAssignees.id })
        .from(meetingAssignees)
        .where(
          and(
            eq(meetingAssignees.meetingId, meetings.id),
            eq(meetingAssignees.userId, userId),
          ),
        ),
    ),
  );

  const [totalResult, meetingList] = await Promise.all([
    db.select({ count: count() }).from(meetings).where(accessCondition),

    db
      .select({
        id: meetings.id,
        projectId: meetings.projectId,
        projectName: projects.name,
        projectImage: projects.image,
        createdBy: meetings.createdBy,
        title: meetings.title,
        description: meetings.description,
        meetingUrl: meetings.meetingUrl,
        startAt: meetings.startAt,
        endAt: meetings.endAt,
        status: meetings.status,
        createdAt: meetings.createdAt,
        updatedAt: meetings.updatedAt,
      })
      .from(meetings)
      .innerJoin(projects, eq(meetings.projectId, projects.id))
      .where(accessCondition)
      .orderBy(desc(meetings.createdAt))
      .limit(limit)
      .offset(offset),
  ]);

  const total = totalResult[0]?.count ?? 0;

  if (!meetingList.length) {
    return {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      meetings: [],
    };
  }

  const meetingIds = meetingList.map((meeting) => meeting.id);

  const assignees = await db
    .select({
      meetingId: meetingAssignees.meetingId,
      id: users.id,
      name: users.name,
      avatar: users.avatar,
    })
    .from(meetingAssignees)
    .innerJoin(users, eq(meetingAssignees.userId, users.id))
    .where(inArray(meetingAssignees.meetingId, meetingIds));

  const assigneesByMeetingId = new Map<string, typeof assignees>();

  for (const assignee of assignees) {
    const current = assigneesByMeetingId.get(assignee.meetingId) ?? [];
    current.push(assignee);
    assigneesByMeetingId.set(assignee.meetingId, current);
  }

  return {
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
    meetings: meetingList.map((meeting) => ({
      ...meeting,
      assignees: (assigneesByMeetingId.get(meeting.id) ?? []).map(
        ({ meetingId, ...assignee }) => assignee,
      ),
    })),
  };
}

export async function updateMeetingById(
  id: string,
  userId: string,
  data: UpdateMeetingData,
  role: Role,
) {
  return await db.transaction(async (tx) => {
    // Администратор может управлять митингом, только если он указан его участником.
    const participantAccess = exists(
      tx
        .select({ id: meetingAssignees.id })
        .from(meetingAssignees)
        .where(
          and(
            eq(meetingAssignees.meetingId, meetings.id),
            eq(meetingAssignees.userId, userId),
          ),
        ),
    );
    const meetingAccess =
      role === ROLES.ADMIN || role === ROLES.SUPERADMIN
        ? participantAccess
        : eq(meetings.createdBy, userId);

    const [existingMeeting] = await tx
      .select({
        id: meetings.id,
        projectId: meetings.projectId,
      })
      .from(meetings)
      .where(and(eq(meetings.id, id), meetingAccess));

    if (!existingMeeting) {
      return null;
    }

    const { assigneeIds, ...meetingData } = data;

    if (assigneeIds !== undefined) {
      const uniqueAssigneeIds = [...new Set(assigneeIds)];

      if (uniqueAssigneeIds.length) {
        const members = await tx
          .select({ userId: projectMembers.userId })
          .from(projectMembers)
          .where(
            and(
              eq(projectMembers.projectId, existingMeeting.projectId),
              inArray(projectMembers.userId, uniqueAssigneeIds),
            ),
          );

        if (members.length !== uniqueAssigneeIds.length) {
          throw createError({
            statusCode: 400,
            statusMessage: "All participants must be project members",
          });
        }
      }

      await tx
        .delete(meetingAssignees)
        .where(eq(meetingAssignees.meetingId, id));

      await tx.insert(meetingAssignees).values(
        [...new Set([userId, ...uniqueAssigneeIds])].map((assigneeId) => ({
          meetingId: id,
          userId: assigneeId,
        })),
      );
    }

    const [updatedMeeting] = await tx
      .update(meetings)
      .set({
        ...meetingData,
        updatedAt: new Date(),
      })
      .where(eq(meetings.id, id))
      .returning();

    return updatedMeeting;
  });
}

export async function deleteMeetingById(
  id: string,
  userId: string,
  role: Role,
) {
  // Проверяем участие в митинге в SQL, без отдельного запроса перед удалением.
  const participantAccess = exists(
    db
      .select({ id: meetingAssignees.id })
      .from(meetingAssignees)
      .where(
        and(
          eq(meetingAssignees.meetingId, meetings.id),
          eq(meetingAssignees.userId, userId),
        ),
      ),
  );
  const meetingAccess =
    role === ROLES.ADMIN || role === ROLES.SUPERADMIN
      ? participantAccess
      : eq(meetings.createdBy, userId);

  const [deletedMeeting] = await db
    .delete(meetings)
    .where(and(eq(meetings.id, id), meetingAccess))
    .returning({ id: meetings.id });

  return deletedMeeting ?? null;
}
