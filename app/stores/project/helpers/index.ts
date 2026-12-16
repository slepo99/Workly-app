import type { ProjectMemberModel } from "~/composables/api/useProjectMembersApi/types";

export function getFormattedMembersForSelect(members: ProjectMemberModel[]) {
  return members.map((member) => ({
    label: member.user.name,
    value: member.user.id,
    avatar: member.user.avatar
      ? {
          src: member.user.avatar,
          alt: member.user.name,
        }
      : undefined,
  }));
}
