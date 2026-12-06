// types/meeting.ts
import type { MeetingStatus } from "~/constants/meetingStatuses";
export interface MeetingAssignee {
  id: string;
  name: string;
  avatar: string | null;
}

export interface MeetingModel {
  id: string;
  projectId: string;
  projectName: string;
  createdBy: string;
  title: string;
  description: string;
  meetingUrl: string | null;
  startAt: string;
  endAt: string;
  status: MeetingStatus;
  createdAt: string;
  updatedAt: string;
  assignees: MeetingAssignee[];
  projectImage: string;
}

export interface MeetingsResponse {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  meetings: MeetingModel[];
}

export interface MeetingUpdateModel {
  title?: string;
  description?: string;
  meetingUrl?: string;
  startAt?: string;
  endAt?: string;
  status?: MeetingStatus;
  assigneeIds?: string[];
  projectId?: string;
}

export interface MeetingCreateeModel {
  title: string; //
  description?: string;
  meetingUrl: string; //
  startAt: string; //
  endAt: string; //
  status?: MeetingStatus;
  assigneeIds?: string[];
  projectId: string; //
}
