import { z } from "zod";
import { MEETING_STATUSES } from "~/constants/meetingStatuses";

type MeetingValidationKey =
  | "meetings.validation.projectRequired"
  | "meetings.validation.titleRequired"
  | "meetings.validation.titleTooLong"
  | "meetings.validation.descriptionTooLong"
  | "meetings.validation.urlRequired"
  | "meetings.validation.invalidUrl"
  | "meetings.validation.invalidDate"
  | "meetings.validation.endBeforeStart";

export function createMeetingFormSchema(t: (key: MeetingValidationKey) => string) {
  return z
    .object({
      projectId: z.uuid(t("meetings.validation.projectRequired")),
      title: z
        .string()
        .min(1, t("meetings.validation.titleRequired"))
        .max(150, t("meetings.validation.titleTooLong")),
      description: z.string().max(1000, t("meetings.validation.descriptionTooLong")),
      meetingUrl: z
        .string()
        .min(1, t("meetings.validation.urlRequired"))
        .pipe(z.url(t("meetings.validation.invalidUrl"))),
      startAt: z.coerce.date(t("meetings.validation.invalidDate")),
      endAt: z.coerce.date(t("meetings.validation.invalidDate")),
      status: z.enum(MEETING_STATUSES),
      assigneeIds: z.array(z.uuid()),
    })
    .refine((data) => data.endAt > data.startAt, {
      message: t("meetings.validation.endBeforeStart"),
      path: ["endAt"],
    });
}

export type MeetingFormData = z.infer<ReturnType<typeof createMeetingFormSchema>>;
// todo: move all schemas to /schemas
