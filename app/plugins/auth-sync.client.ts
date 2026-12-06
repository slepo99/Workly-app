import { useResetStores } from "~/composables/useResetStores";

export default defineNuxtPlugin(() => {
  const { resetAllStores } = useResetStores();
  const channel = new BroadcastChannel("auth");

  channel.addEventListener("message", async (event) => {
    if (event.data?.type !== "logout") {
      return;
    }

    resetAllStores();
    await navigateTo("/login");
  });
});
