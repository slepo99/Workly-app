import { z } from "zod";
import { MEETING_STATUSES } from "~/constants/meetingStatuses";

export const meetingFormSchema = z
  .object({
    projectId: z.uuid(),
    title: z.string().min(1, "Title is required").max(150),
    description: z.string().max(1000),
    meetingUrl: z.union([z.url(), z.literal("")]),
    startAt: z.coerce.date(),
    endAt: z.coerce.date(),
    status: z.enum(MEETING_STATUSES),
    assigneeIds: z.array(z.uuid()),
  })
  .refine((data) => data.endAt > data.startAt, {
    message: "End date must be later than start date",
    path: ["endAt"],
  });

export type MeetingFormData = z.infer<typeof meetingFormSchema>;