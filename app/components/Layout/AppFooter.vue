<template>
  <UFooter
    :ui="{
      root: 'border-t border-default',
      center: 'flex flex-row gap-2 m-0',
    }"
  >
    <template #left>
      <div
        class="flex flex-col gap-2 justify-center items-center lg:items-start"
      >
        <p class="text-muted text-sm text-center">
          {{ t("footer.copyright", { year: new Date().getFullYear() }) }}
        </p>
        <p class="text-muted text-sm text-center">
          {{ t("footer.tagline") }}
        </p>
      </div>
    </template>
    <template #default>
      <UButton
        icon="i-simple-icons-github"
        color="neutral"
        variant="ghost"
        to="https://github.com/slepo99"
        target="_blank"
        aria-label="GitHub"
      />
      <UButton
        icon="i-simple-icons-linkedin"
        color="neutral"
        variant="ghost"
        to="https://www.linkedin.com/in/slepospb/"
        target="_blank"
        aria-label="LinkedIn"
      />
      <UButton
        icon="i-simple-icons-instagram"
        color="neutral"
        variant="ghost"
        to="https://www.instagram.com/i.c.e._.c.o.l.d/"
        target="_blank"
        aria-label="Instagram"
      />
    </template>
    <template #right>
      <UNavigationMenu :items="items" variant="link" />
    </template>
  </UFooter>
</template>

<script setup lang="ts">
import type { NavigationMenuItem } from "@nuxt/ui";

const { t } = useI18n();

const items = computed<NavigationMenuItem[]>(() => [
  { label: t("footer.privacy"), to: "/privacy" },
  { label: t("footer.terms"), to: "/terms" },
  { label: t("footer.contact"), to: "/contact" },
]);
</script>

<style scoped></style>
