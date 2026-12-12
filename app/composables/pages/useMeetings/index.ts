import { useMeetingsStore } from "~/stores/meetings";

export function useMeetings() {
  const meetingsStore = useMeetingsStore();
  const route = useRoute();
  const router = useRouter();
  const toast = useToast();
  const { t } = useI18n();
  const { isLoading: isMeetingsLoading, run } = useLatestLoading();

  function getRoutePage() {
    const page = Number(route.query.page);

    return Number.isInteger(page) && page > 0 ? page : 1;
  }

  meetingsStore.page = getRoutePage();

  watch(
    () => meetingsStore.page,
    (page) => {
      void router.replace({
        query: { ...route.query, page: page === 1 ? undefined : String(page) },
      });
    },
  );

  watch(
    () => route.query.page,
    () => {
      const page = getRoutePage();

      if (meetingsStore.page !== page) {
        meetingsStore.page = page;
        void onLoadMeetings(page);
      }
    },
  );

  async function firstLoadMeetings() {
    try {
      await callOnce(
        "meetings",
        async () => {
          await meetingsStore.loadMeetings(meetingsStore.page);
        },
        { mode: "navigation" },
      );
    } catch {
      toast.add({
        title: t("meetings.toast.loadFailedTitle"),
        description: t("meetings.toast.loadFailed"),
        color: "error",
      });
    }
  }

  async function onLoadMeetings(page = meetingsStore.page) {
    try {
      await run(() => meetingsStore.loadMeetings(page));
    } catch {
      toast.add({
        title: t("meetings.toast.loadFailedTitle"),
        description: t("meetings.toast.loadFailed"),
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
