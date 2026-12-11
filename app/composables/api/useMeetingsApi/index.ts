import { MEETINGS_PAGINATION } from "~/constants/api";
import type {
  MeetingCreateeModel,
  MeetingsResponse,
  MeetingUpdateModel,
} from "./types";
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

  const patchMeeting = ({
    meetingId,
    data,
  }: {
    meetingId: string;
    data: Partial<MeetingUpdateModel>;
  }) => {
    return $api<MeetingsResponse>(`${API.GET_MEETINGS}/${meetingId}`, {
      method: "PATCH",
      body: { ...data },
    });
  };

  const postMeeting = (data: MeetingCreateeModel) => {
    return $api<MeetingsResponse>(API.GET_MEETINGS, {
      method: "POST",
      body: { ...data },
    });
  };
  const deleteMeeting = (meetingId: string) => {
    return $api(`${API.GET_MEETINGS}/${meetingId}`, {
      method: "DELETE",
    });
  };
  return {
    getMeetings,
    patchMeeting,
    postMeeting,
    deleteMeeting,
  };
}
