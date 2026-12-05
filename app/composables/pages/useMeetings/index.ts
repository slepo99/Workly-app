import { useMeetingsStore } from "~/stores/meetings";
// import { useToast } from "#imports";

export function useMeetings() {
  const meetingsStore = useMeetingsStore();
  const toast = useToast();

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
  async function loadMeetings(page: number) {
    try {
      await meetingsStore.loadMeetings(page);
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
    loadMeetings
  };
}
