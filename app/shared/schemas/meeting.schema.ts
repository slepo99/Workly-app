import { z } from "zod";
import { MEETING_STATUSES } from "~/constants/meetingStatuses";

export const meetingFormSchema = z
  .object({
    projectId: z.uuid("Please select a project"),
    title: z.string().min(1, "Title is required").max(150),
    description: z.string().max(1000),
    meetingUrl: z
      .string()
      .min(1, "Meeting URL is required")
      .pipe(z.url("Invalid meeting URL")),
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
// todo: move all schemas to /schemas
