import { defineStore } from "pinia";
import { MEETINGS_PAGINATION } from "~/constants/api";
import type { MeetingModel } from "~/composables/api/useMeetingsApi/types";
import type { AvailableProjectsModel } from "~/composables/api/useProjectsApi/types";
import type { ProjectMemberModel } from "~/composables/api/useProjectMembersApi/types";
import { getFormattedMembersForSelect } from "../project/helpers";

const meetingsControllers = new WeakMap<object, AbortController>();

interface MeetingsStateModel {
  page: number;
  total: number;
  totalPages: number;
  meetings: MeetingModel[];
  availableProjects: AvailableProjectsModel[];
  projectMembers: ProjectMemberModel[];
}
export const useMeetingsStore = defineStore("meetings", {
  state: (): MeetingsStateModel => {
    return {
      page: MEETINGS_PAGINATION.PAGE,
      total: 0,
      totalPages: 0,
      meetings: [],
      availableProjects: [],
      projectMembers: [],
    };
  },

  getters: {
    getMembersForSelect(state) {
      return getFormattedMembersForSelect(state.projectMembers);
    },
  },

  actions: {
    cancelMeetingsLoad() {
      const controller = meetingsControllers.get(this.$state);

      if (!controller) {
        return;
      }

      controller.abort();
      meetingsControllers.delete(this.$state);
    },

    async loadMeetings(page = MEETINGS_PAGINATION.PAGE) {
      const { getMeetings } = useMeetingsApi();

      this.cancelMeetingsLoad();

      const controller = new AbortController();

      meetingsControllers.set(this.$state, controller);
      try {
        const response = await getMeetings({
          page,
          limit: MEETINGS_PAGINATION.LIMIT,
        });

        if (
          controller.signal.aborted ||
          meetingsControllers.get(this.$state) !== controller
        ) {
          return;
        }
        this.meetings = response.meetings;
        this.page = response.page;
        this.totalPages = response.totalPages;
        this.total = response.total;
      } catch (error) {
        if (controller.signal.aborted) {
          return;
        }
        throw error;
      } finally {
        if (meetingsControllers.get(this.$state) === controller) {
          meetingsControllers.delete(this.$state);
        }
      }
    },

    updateMeetingInStore(meeting: MeetingModel) {
      const meetingIndex = this.meetings.findIndex(
        (currentMeeting) => currentMeeting.id === meeting.id,
      );

      if (meetingIndex !== -1) {
        this.meetings[meetingIndex] = meeting;
      }
    },

    removeMeetingFromStore(meetingId: string) {
      const meetingIndex = this.meetings.findIndex(
        (meeting) => meeting.id === meetingId,
      );

      if (meetingIndex === -1) {
        return;
      }

      this.meetings.splice(meetingIndex, 1);
      this.total = Math.max(0, this.total - 1);
      this.totalPages = Math.ceil(this.total / MEETINGS_PAGINATION.LIMIT);
    },

    async loadAvailableProjects() {
      const { getAvailableProjects } = useProjectsApi();
      const projects = await getAvailableProjects();
      this.availableProjects = projects;
    },

    async loadProjectMembers(projectId: string) {
      const { getProjectMembersById } = useProjectMembersApi();

      const projectMembers = await getProjectMembersById(projectId);

      this.projectMembers = projectMembers;
    },
  },
});
