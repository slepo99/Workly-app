<template>
  <UPage>
    <div class="mx-auto max-w-4xl">
      <div class="mb-8">
        <UBadge color="primary" variant="subtle" class="mb-3">
          {{ t("terms.eyebrow") }}
        </UBadge>
        <h1 class="text-3xl font-semibold sm:text-4xl">
          {{ t("terms.title") }}
        </h1>
        <p class="mt-3 max-w-3xl text-muted">
          {{ t("terms.intro") }}
        </p>
      </div>

      <div class="space-y-4">
        <UCard
          v-for="(section, index) in sections"
          :key="section.title"
          class="card-shadow"
        >
          <div class="flex items-start gap-4">
            <span
              class="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary"
            >
              {{ index + 1 }}
            </span>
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
          {{ t("terms.questions") }}
          <NuxtLink
            to="/contact"
            class="font-medium text-primary hover:underline"
          >
            {{ t("terms.contactLink") }}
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
  title: () => t("terms.title"),

  description: () => t("terms.intro"),

  indexable: true,
});

const sections = computed(() =>
  ["service", "account", "content", "conduct", "availability"].map((key) => ({
    title: t(`terms.sections.${key}.title`),
    body: t(`terms.sections.${key}.body`),
  })),
);
</script>
