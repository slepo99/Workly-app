<template>
  <UPage>
    <div class="mx-auto max-w-4xl">
      <div class="mb-8">
        <UBadge color="primary" variant="subtle" class="mb-3">
          {{ t("privacy.eyebrow") }}
        </UBadge>
        <h1 class="text-3xl font-semibold sm:text-4xl">
          {{ t("privacy.title") }}
        </h1>
        <p class="mt-3 max-w-3xl text-muted">
          {{ t("privacy.intro") }}
        </p>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <UCard
          v-for="section in sections"
          :key="section.title"
          class="card-shadow"
        >
          <div class="flex items-start gap-3">
            <UIcon
              :name="section.icon"
              class="mt-1 size-5 shrink-0 text-primary"
            />
            <div>
              <h2 class="font-semibold">{{ section.title }}</h2>
              <p class="mt-2 text-sm leading-6 text-muted">
                {{ section.body }}
              </p>
            </div>
          </div>
        </UCard>
      </div>

      <UCard class="mt-4">
        <p class="text-sm text-muted">
          {{ t("privacy.questions") }}
          <NuxtLink
            to="/contact"
            class="font-medium text-primary hover:underline"
          >
            {{ t("privacy.contactLink") }}
          </NuxtLink>
        </p>
      </UCard>
    </div>
  </UPage>
</template>

<script setup lang="ts">
definePageMeta({ layout: "public" });

const { t } = useI18n();

useAppSeo({
  title: () => t("privacy.title"),

  description: () => t("privacy.intro"),

  indexable: true,
});

const sections = computed(() => [
  {
    title: t("privacy.sections.account.title"),
    body: t("privacy.sections.account.body"),
    icon: "i-lucide-user-round",
  },
  {
    title: t("privacy.sections.workspace.title"),
    body: t("privacy.sections.workspace.body"),
    icon: "i-lucide-folder-kanban",
  },
  {
    title: t("privacy.sections.use.title"),
    body: t("privacy.sections.use.body"),
    icon: "i-lucide-settings-2",
  },
  {
    title: t("privacy.sections.access.title"),
    body: t("privacy.sections.access.body"),
    icon: "i-lucide-shield-check",
  },
]);
</script>
