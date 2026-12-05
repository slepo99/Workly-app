import { z } from "zod";
import { MEETING_STATUSES } from "~/constants/meetingStatuses";
const meetingFields = {
  title: z.string().min(1).max(150),
  description: z.string().max(1000).optional(),
  meetingUrl: z.url().nullable().optional(),
  startAt: z.coerce.date(),
  endAt: z.coerce.date(),
};

export const createMeetingSchema = z
  .object({
    projectId: z.uuid(),
    ...meetingFields,
    assigneeIds: z.array(z.uuid()).optional(),
  })
  .refine((data) => data.endAt > data.startAt, {
    message: "End date must be later than start date",
    path: ["endAt"],
  });



export const updateMeetingSchema = z
  .object({
    ...meetingFields,
    assigneeIds: z.array(z.uuid()).optional(),
    status: z.enum(MEETING_STATUSES).optional(),
  })
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided",
  })
  .refine(
    (data) =>
      !data.startAt ||
      !data.endAt ||
      data.endAt > data.startAt,
    {
      message: "End date must be later than start date",
      path: ["endAt"],
    },
  );

export type CreateMeetingData = z.infer<typeof createMeetingSchema>;
export type UpdateMeetingData = z.infer<typeof updateMeetingSchema>;