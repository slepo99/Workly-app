import { useAuthStore } from "~/stores/auth";

export default defineNuxtRouteMiddleware(async (to) => {
  const authStore = useAuthStore();

  await callOnce("auth-user", async () => {
    await authStore.fetchMe();
  });

  if (to.matched.length === 0 || to.name === "slug") return;

  const isAuthPage = to.path === "/login" || to.path === "/register";
  const isPublicPage = ["/privacy", "/terms", "/contact"].includes(to.path);

  if (!authStore.user && !isAuthPage && !isPublicPage) {
    return navigateTo("/login");
  }

  if (authStore.user && isAuthPage) {
    return navigateTo("/");
  }
});
