<script setup lang="ts">
import type { NuxtError } from "#app";
import { useAuthStore } from "~/stores/auth";

const props = defineProps<{
  error: NuxtError;
}>();

const authStore = useAuthStore();
const { t } = useI18n();

const isNotFound = computed(() => props.error.statusCode === 404);

const layoutName = computed(() =>
  authStore.user ? "default" : "public",
);

const pageTitle = computed(() =>
  isNotFound.value
    ? t("errorPage.notFound.title")
    : t("errorPage.generic.title"),
);

const pageDescription = computed(() =>
  isNotFound.value
    ? t("errorPage.notFound.description")
    : t("errorPage.generic.description"),
);

useAppSeo({
  title: pageTitle,
  description: pageDescription,
});

function goHome() {
  clearError({ redirect: "/" });
}

function goToContact() {
  clearError({ redirect: "/contact" });
}
</script>

<template>
  <NuxtLayout :name="layoutName">
    <div class="flex flex-1 items-center justify-center">
      <UCard class="card-shadow w-full max-w-2xl">
        <div
          class="flex flex-col items-center px-4 py-12 text-center sm:px-8 sm:py-16"
        >
          <div
            class="mb-6 flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary"
          >
            <UIcon name="i-lucide-folder-search" class="size-8" />
          </div>

          <UBadge color="primary" variant="subtle">
            {{
              isNotFound
                ? t("errorPage.notFound.badge")
                : t("errorPage.generic.badge")
            }}
          </UBadge>

          <p
            class="mt-4 text-8xl leading-none font-bold tracking-tighter text-primary sm:text-9xl"
            aria-hidden="true"
          >
            {{ error.statusCode || 500 }}
          </p>

          <h1 class="mt-6 text-2xl font-semibold sm:text-3xl">
            {{ pageTitle }}
          </h1>

          <p class="mt-3 max-w-md text-sm leading-6 text-muted sm:text-base">
            {{ pageDescription }}
          </p>

          <div
            class="mt-8 flex w-full flex-col justify-center gap-3 sm:w-auto sm:flex-row"
          >
            <UButton
              :label="t('errorPage.actions.home')"
              icon="i-lucide-house"
              color="primary"
              class="justify-center"
              @click="goHome"
            />

            <UButton
              :label="t('errorPage.actions.contact')"
              icon="i-lucide-message-circle"
              color="neutral"
              variant="outline"
              class="justify-center"
              @click="goToContact"
            />
          </div>
        </div>
      </UCard>
    </div>
  </NuxtLayout>
</template>