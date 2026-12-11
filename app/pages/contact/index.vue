<template>
  <UPage>
    <div class="mx-auto max-w-3xl">
      <div class="mb-8">
        <UBadge color="primary" variant="subtle" class="mb-3">
          {{ t("contact.eyebrow") }}
        </UBadge>
        <h1 class="text-3xl font-semibold sm:text-4xl">
          {{ t("contact.title") }}
        </h1>
        <p class="mt-3 max-w-2xl text-muted">
          {{ t("contact.intro") }}
        </p>
      </div>

      <div class="grid gap-3 sm:grid-cols-2">
        <UCard
          v-for="method in methods"
          :key="method.label"
          class="card-shadow"
        >
          <a
            :href="method.href"
            :target="method.external ? '_blank' : undefined"
            :rel="method.external ? 'noopener noreferrer' : undefined"
            class="group flex min-w-0 items-center gap-3"
          >
            <span
              class="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"
            >
              <UIcon :name="method.icon" class="size-5" />
            </span>
            <span class="min-w-0">
              <span class="block text-sm text-muted">{{ method.label }}</span>
              <span class="block truncate font-medium group-hover:text-primary">
                {{ method.value }}
              </span>
            </span>
            <UIcon
              v-if="method.external"
              name="i-lucide-arrow-up-right"
              class="ml-auto size-4 shrink-0 text-muted"
            />
          </a>
        </UCard>
      </div>
    </div>
  </UPage>
</template>

<script setup lang="ts">
definePageMeta({ layout: "public" });

const { t } = useI18n();

useAppSeo({
  title: () => t("contact.title"),

  description: () => t("contact.intro"),

  indexable: true,
});

const methods = computed(() => [
  {
    label: t("contact.methods.email"),
    value: "slepospb@gmail.com",
    href: "mailto:slepospb@gmail.com",
    icon: "i-lucide-mail",
    external: false,
  },
  {
    label: t("contact.methods.github"),
    value: "github.com/slepo99",
    href: "https://github.com/slepo99",
    icon: "i-simple-icons-github",
    external: true,
  },
  {
    label: t("contact.methods.linkedin"),
    value: "linkedin.com/in/slepospb",
    href: "https://www.linkedin.com/in/slepospb/",
    icon: "i-simple-icons-linkedin",
    external: true,
  },
  {
    label: t("contact.methods.instagram"),
    value: "instagram.com/i.c.e._.c.o.l.d",
    href: "https://www.instagram.com/i.c.e._.c.o.l.d/",
    icon: "i-simple-icons-instagram",
    external: true,
  },
]);
</script>
