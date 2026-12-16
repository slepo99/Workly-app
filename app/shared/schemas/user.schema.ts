import { ROLES, type ROLE } from "~/constants/roles";
import { z } from "zod";

export function createUserEditSchema(t: (key: string) => string) {
  return z.object({
    name: z
      .string()
      .min(1, t("users.detail.validation.nameRequired"))
      .max(100, t("users.detail.validation.nameTooLong")),
    email: z
      .string()
      .min(1, t("users.detail.validation.emailRequired"))
      .max(250, t("users.detail.validation.emailTooLong")),
    position: z.string().max(100, t("users.detail.validation.positionTooLong")),
    role: z.enum(Object.values(ROLES) as [ROLE, ...ROLE[]]),
    avatar: z.custom<File | null>(
      (value) =>
        value === null ||
        (typeof File !== "undefined" && value instanceof File),
      {
        message: t("users.detail.validation.invalidImage"),
      },
    ),
  });
}
