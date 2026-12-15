
import { beforeEach, describe, expect, it, vi } from "vitest";
import { mockNuxtImport } from "@nuxt/test-utils/runtime";

import { useProjectMembersApi } from "~/composables/api/useProjectMembersApi";
import { ROLES } from "~/constants/roles";

import type {
  ProjectMemberModel,
  ProjectMemberPostModel,
  AllProjectMembersResponseModel,
} from "~/composables/api/useProjectMembersApi/types";

const mocks = vi.hoisted(() => {
  const $api = vi.fn();

  const $fetch = Object.assign(vi.fn(), {
    create: vi.fn(() => $api),
  });

  return {
    $api,
    $fetch,
  };
});

mockNuxtImport("$fetch", () => mocks.$fetch);

function createProjectMember(): ProjectMemberModel {
  return {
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
      avatar: "https://example.com/avatar.png",
      createdAt: "2026-01-01T10:00:00",
    },
  };
}

function createUpdatedMember(): AllProjectMembersResponseModel {
  return {
    id: "member-1",
    userId: "user-1",
    projectId: "project-1",
    role: "manager",
    createdAt: "2026-01-05T10:00:00",
  };
}

describe("useProjectMembersApi", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("getProjectMembersById", () => {
    it("sends GET request to retrieve project members", async () => {
      const members = [createProjectMember()];

      mocks.$api.mockResolvedValue(members);

      const { getProjectMembersById } = useProjectMembersApi();

      const result = await getProjectMembersById("project-1");

      expect(mocks.$api).toHaveBeenCalledWith(
        "/projects/project-1/members",
      );

      expect(result).toEqual(members);
    });
  });

  describe("addProjectMember", () => {
    it("sends POST request with project members data", async () => {
      const data: ProjectMemberPostModel = {
        projectId: "project-1",
        members: [
          {
            userId: "user-1",
            role: "developer",
          },
          {
            userId: "user-2",
            role: "designer",
          },
        ],
      };

      const response = { success: true };

      mocks.$api.mockResolvedValue(response);

      const { addProjectMember } = useProjectMembersApi();

      const result = await addProjectMember(data);

      expect(mocks.$api).toHaveBeenCalledWith(
        "/project-members",
        {
          method: "POST",
          body: data,
        },
      );

      expect(result).toEqual(response);
    });
  });

  describe("updateMemberRole", () => {
    it("sends PATCH request with project ID, user ID and role", async () => {
      const response = createUpdatedMember();

      mocks.$api.mockResolvedValue(response);

      const { updateMemberRole } = useProjectMembersApi();

      const result = await updateMemberRole(
        "project-1",
        "user-1",
        ROLES.MANAGER,
      );

      expect(mocks.$api).toHaveBeenCalledWith(
        "/project-members/role",
        {
          method: "PATCH",
          body: {
            projectId: "project-1",
            userId: "user-1",
            role: ROLES.MANAGER,
          },
        },
      );

      expect(result).toEqual(response);
    });
  });

  describe("deleteProjectMember", () => {
    it("sends DELETE request with member ID", async () => {
      mocks.$api.mockResolvedValue(undefined);

      const { deleteProjectMember } = useProjectMembersApi();

      await deleteProjectMember("member-1");

      expect(mocks.$api).toHaveBeenCalledWith(
        "/project-members/member-1",
        {
          method: "DELETE",
        },
      );
    });
  });
});
