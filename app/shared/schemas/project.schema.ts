import {
  PROJECT_STATUSES,
  type ProjectStatus,
} from "~/constants/projectStatuses";
import { z } from "zod";

export function createProjectFormSchema(
  t: (key: string) => string,
  prefix: "projects" | "project.edit" = "projects",
) {
  return z.object({
    name: z
      .string()
      .min(1, t(`${prefix}.validation.nameRequired`))
      .max(150, t(`${prefix}.validation.nameTooLong`)),
    description: z
      .string()
      .max(1000, t(`${prefix}.validation.descriptionTooLong`)),
    status: z.enum(
      Object.values(PROJECT_STATUSES) as [ProjectStatus, ...ProjectStatus[]],
    ),
    image: z.custom<File | null>(
      (value) =>
        value === null ||
        (typeof File !== "undefined" && value instanceof File),
      {
        message: t(`${prefix}.validation.invalidImage`),
      },
    ),
  });
}
