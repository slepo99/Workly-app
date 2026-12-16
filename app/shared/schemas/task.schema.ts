import { z } from "zod";

export function createTaskCreateSchema(t: (key: string) => string) {
  return z.object({
    title: z.string().min(1, t("tasks.validation.titleRequired")),
    description: z.string().optional(),
    status: z.string().min(1, t("tasks.validation.statusRequired")),
    assigneeIds: z.array(z.string()),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    projectId: z.string(),
  });
}

export function createTaskEditSchema(t: (key: string) => string) {
  return z.object({
    title: z.string().trim().min(1, t("tasks.validation.titleRequired")),
    description: z.string().optional(),
    status: z.string().min(1, t("tasks.validation.statusRequired")),
    assigneeIds: z.array(z.string().uuid()),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
  });
}
