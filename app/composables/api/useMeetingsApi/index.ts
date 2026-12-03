import { MEETINGS_PAGINATION } from "~/constants/api";
import type { MeetingsResponse } from "./types";
export function useMeetingsApi() {
  const { $api } = useNuxtApp();

  enum API {
    GET_MEETINGS = "/meetings",
  }

  const getMeetings = ({
    page = MEETINGS_PAGINATION.PAGE,
    limit = MEETINGS_PAGINATION.LIMIT,
  }: {
    page?: number;
    limit?: number;
  }) => {
    return $api<MeetingsResponse>(API.GET_MEETINGS, {
      query: {
        page,
        limit,
      },
    });
  };

  return {
    getMeetings,
  };
}
