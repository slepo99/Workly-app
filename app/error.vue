<template>
  <UApp :toaster="{ position: 'top-right' }" :locale="uiLocale">
    <div class="flex min-h-screen flex-col">
      <LayoutAppHeader v-if="authStore.isAuthenticated" />
      <LayoutAppLoginHeader v-else />

      <main class="flex flex-1 items-center justify-center px-4 py-8">
        <UCard class="card-shadow max-w-xl">
          <div class="flex flex-col items-center py-6 text-center sm:py-10">
            <div class="relative mb-6 flex items-center justify-center">
              <span
                class="select-none text-[8rem] leading-none font-black text-primary/10 sm:text-[11rem]"
              >
                {{ statusCode }}
              </span>
              <span
                class="absolute flex size-20 items-center justify-center rounded-2xl bg-primary/10 text-primary"
              >
                <UIcon :name="icon" class="size-10" />
              </span>
            </div>

            <UBadge color="primary" variant="subtle" class="mb-3">
              {{ t(`errorPage.${contentKey}.badge`) }}
            </UBadge>

            <h1 class="text-2xl font-semibold sm:text-3xl">
              {{ t(`errorPage.${contentKey}.title`) }}
            </h1>

            <p class="mt-3 max-w-md text-muted">
              {{ t(`errorPage.${contentKey}.description`) }}
            </p>

            <code
              v-if="isNotFound"
              class="mt-4 max-w-full rounded-md bg-elevated px-2 py-1 text-xs break-all text-muted"
            >
              {{ route.path }}
            </code>

            <div class="mt-8 flex flex-wrap items-center justify-center gap-3">
              <UButton
                :icon="
                  authStore.isAuthenticated
                    ? 'i-lucide-layout-dashboard'
                    : 'i-lucide-log-in'
                "
                class="cursor-pointer"
                @click="goTo(homeTarget)"
              >
                {{
                  authStore.isAuthenticated
                    ? t("errorPage.actions.home")
                    : t("errorPage.actions.login")
                }}
              </UButton>

              <UButton
                icon="i-lucide-mail"
                color="neutral"
                variant="outline"
                class="cursor-pointer"
                @click="goTo('/contact')"
              >
                {{ t("errorPage.actions.contact") }}
              </UButton>
            </div>
          </div>
        </UCard>
      </main>

      <LayoutAppFooter />
    </div>
  </UApp>
</template>

<script setup lang="ts">
import type { NuxtError } from "#app";
import { en, uk } from "@nuxt/ui/locale";
import { LOCALES } from "~/constants/locale";
import { useAuthStore } from "~/stores/auth";

const props = defineProps<{
  error: NuxtError;
}>();

const { t, locale } = useI18n();
const route = useRoute();
const authStore = useAuthStore();

const uiLocale = computed(() => (locale.value === LOCALES.UK ? uk : en));

const statusCode = computed(() => props.error.statusCode ?? 500);
const isNotFound = computed(() => statusCode.value === 404);
const contentKey = computed(() => (isNotFound.value ? "notFound" : "generic"));
const icon = computed(() =>
  isNotFound.value ? "i-lucide-search-x" : "i-lucide-triangle-alert",
);

const homeTarget = computed(() => (authStore.isAuthenticated ? "/" : "/login"));

useAppSeo({
  title: () => t(`errorPage.${contentKey.value}.title`),
  description: () => t(`errorPage.${contentKey.value}.description`),
});

function goTo(path: string) {
  clearError({ redirect: path });
}
</script>
