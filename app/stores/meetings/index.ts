import { defineStore } from "pinia";
import { MEETINGS_PAGINATION } from "~/constants/api";
import type { MeetingModel } from "~/composables/api/useMeetingsApi/types";
import type { AvailableProjectsModel } from "~/composables/api/useProjectsApi/types";
interface MeetingsStateModel {
  page: number;
  total: number;
  totalPages: number;
  meetings: MeetingModel[];
  availableProjects: AvailableProjectsModel[]
}
export const useMeetingsStore = defineStore("meetings", {
  state: (): MeetingsStateModel => {
    return {
      page: MEETINGS_PAGINATION.PAGE,
      total: 0,
      totalPages: 0,
      meetings: [],
      availableProjects: []
    };
  },

  getters: {},

  actions: {
    async loadMeetings(page = MEETINGS_PAGINATION.PAGE) {
      const { getMeetings } = useMeetingsApi();
      
      const response = await getMeetings({
        page,
        limit: MEETINGS_PAGINATION.LIMIT,
      });

      this.meetings = response.meetings;
      this.page = response.page;
      this.totalPages = response.page;
      this.total = response.total;
    },

    async loadAvailableProjects() {
      const { getAvailableProjects } = useProjectsApi()
      const projects = await getAvailableProjects()
      this.availableProjects = projects
    }
  },
});
