import { useResetStores } from "~/composables/useResetStores";
import { useAuthStore } from "~/stores/auth";

export default defineNuxtPlugin(() => {
  const authStore = useAuthStore();
  const { resetAllStores } = useResetStores();
  const channel = new BroadcastChannel("auth");

  channel.addEventListener("message", async (event) => {
    if (event.data?.type !== "logout") {
      return;
    }

    if (!authStore.isAuthenticated) {
      return;
    }

    resetAllStores();
    await navigateTo("/login");
  });
});
