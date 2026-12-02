import { z } from "zod";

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
  .object(meetingFields)
  .partial()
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