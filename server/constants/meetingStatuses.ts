export const MEETING_STATUSES = {
  SCHEDULED: "scheduled",
  CANCELLED: "cancelled",
} as const;

export type MeetingStatus =
  (typeof MEETING_STATUSES)[keyof typeof MEETING_STATUSES];
