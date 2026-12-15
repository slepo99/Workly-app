
import { describe, it, expect } from "vitest";
import { getFormattedMembersForSelect } from "~/stores/project/helpers";
import type { ProjectMemberModel } from "~/composables/api/useProjectMembersApi/types";
import { ROLES } from "~/constants/roles";

describe("getFormattedMembersForSelect", () => {
  it("maps project members to select options", () => {
    const members: ProjectMemberModel[] = [
      {
        id: "member-1",
        projectId: "project-1",
        role: "developer",
        createdAt: "2026-01-05T10:00:00",
        user: {
          id: "user-1",
          name: "Anna",
          email: "anna@example.com",
          role: ROLES.WORKER,
          position: "Developer",
          avatar: "https://example.com/anna.png",
          createdAt: "2026-01-01T10:00:00",
        },
      },
      {
        id: "member-2",
        projectId: "project-1",
        role: "designer",
        createdAt: "2026-01-05T10:00:00",
        user: {
          id: "user-2",
          name: "Max",
          email: "max@example.com",
          role: ROLES.WORKER,
          position: "Designer",
          avatar: null,
          createdAt: "2026-01-02T10:00:00",
        },
      },
    ];

    expect(getFormattedMembersForSelect(members)).toEqual([
      {
        label: "Anna",
        value: "user-1",
        avatar: {
          src: "https://example.com/anna.png",
          alt: "Anna",
        },
      },
      {
        label: "Max",
        value: "user-2",
        avatar: undefined,
      },
    ]);
  });

  it("returns an empty array when there are no members", () => {
    expect(getFormattedMembersForSelect([])).toEqual([]);
  });
});
