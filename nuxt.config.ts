// nuxt.config.ts

export default defineNuxtConfig({
  compatibilityDate: "2025-07-15",

  devtools: {
    enabled: false,
  },

  runtimeConfig: {
    public: {
      apiBaseUrl: "/api",
    },
  },
  app: {
    head: {
      title: "Project management for teams",
      titleTemplate: "%s | Workly",
      link: [{ rel: "icon", type: "image/png", href: "/favicon.png" }],
      meta: [
        {
          name: "description",
          content: "Workly helps teams manage projects, tasks, and meetings.",
        },
        { name: "robots", content: "noindex, nofollow" },
        { name: "googlebot", content: "noindex, nofollow" },
        { name: "theme-color", content: "#ffffff" },
      ],
    },
  },
  imports: {
    dirs: [
      "~/composables",
      "~/composables/*/index.{ts,js,mjs,mts}",
      "~/composables/api/*/index.{ts,js,mjs,mts}",
    ],
  },
  modules: ["@nuxt/ui", "@nuxtjs/i18n", "@pinia/nuxt", "@nuxt/eslint"],
  css: ["~/assets/css/main.css"],
  colorMode: {
    preference: "system",
    fallback: "light",
  },
  i18n: {
    strategy: "no_prefix",
    locales: [
      {
        code: "en",
        name: "English",
        files: [
          "en.json",
          "en/dashboard.json",
          "en/projects.json",
          "en/project.json",
          "en/tasks.json",
          "en/users.json",
          "en/meetings.json",
          "en/privacy.json",
          "en/terms.json",
          "en/contact.json",
        ],
      },
      {
        code: "uk",
        name: "Українська",
        files: [
          "uk.json",
          "uk/dashboard.json",
          "uk/projects.json",
          "uk/project.json",
          "uk/tasks.json",
          "uk/users.json",
          "uk/meetings.json",
          "uk/privacy.json",
          "uk/terms.json",
          "uk/contact.json",
        ],
      },
    ],
    defaultLocale: "en",
  },
});
