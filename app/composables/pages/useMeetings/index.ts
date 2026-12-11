import { useMeetingsStore } from "~/stores/meetings";
import { useProjectStore } from "~/stores/project";

export function useMeetings() {
  const meetingsStore = useMeetingsStore();
  const projectStore = useProjectStore();
  const toast = useToast();
  const { isLoading: isMeetingsLoading, run } = useLatestLoading();
  async function firstLoadMeetings() {
    try {
      await callOnce(
        "meetings",
        async () => {
          await meetingsStore.loadMeetings();
        },
        { mode: "navigation" },
      );
    } catch (error) {
      toast.add({
        title: "Error",
        description: "Error loadings meetings",
        color: "error",
      });
    }
  }

  async function onLoadMeetings(page: number) {
    try {
      await run(() => meetingsStore.loadMeetings(page));
    } catch (error) {
      toast.add({
        title: "Error",
        description: "Error loading meetings",
        color: "error",
      });
    }
  }

  return {
    firstLoadMeetings,
    onLoadMeetings,
    isMeetingsLoading,
  };
}
