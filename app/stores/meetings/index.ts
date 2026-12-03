import { defineStore } from "pinia";
import { MEETINGS_PAGINATION } from "~/constants/api";
import type { MeetingModel } from "~/composables/api/useMeetingsApi/types";
interface MeetingsStateModel {
  page: number;
  total: number;
  totalPages: number;
  meetings: MeetingModel[];
}
export const useMeetingsStore = defineStore("meetings", {
  state: (): MeetingsStateModel => {
    return {
      page: MEETINGS_PAGINATION.PAGE,
      total: 0,
      totalPages: 0,
      meetings: [],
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
  },
});
