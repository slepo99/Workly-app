import { z } from "zod";
import {
  TASK_STATUSES,
  type TaskStatus,
} from "~~/server/constants/taskStatuses";

const taskStatusSchema = z.enum(
  Object.values(TASK_STATUSES) as [TaskStatus, ...TaskStatus[]],
);

const optionalDateSchema = z.preprocess(
  (value) => (value === "" || value === null ? undefined : value),
  z.coerce.date().optional(),
);

const taskFields = {
  projectId: z.uuid(),
  assigneeIds: z.array(z.uuid()).optional(),
  title: z.string().min(1).max(150),
  description: z.string().max(1000).optional(),
  status: taskStatusSchema.optional(),
  startDate: optionalDateSchema,
  endDate: optionalDateSchema,
};

const validDateRange = (data: { startDate?: Date; endDate?: Date }) =>
  !data.startDate || !data.endDate || data.startDate <= data.endDate;

export const createTaskSchema = z
  .object(taskFields)
  .refine(validDateRange, {
    message: "End date must be on or after start date",
    path: ["endDate"],
  });

export const updateTaskSchema = z
  .object(taskFields)
  .partial()
  .refine(validDateRange, {
    message: "End date must be on or after start date",
    path: ["endDate"],
  });
