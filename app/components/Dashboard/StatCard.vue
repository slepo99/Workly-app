<template>
  <UCard class="card-shadow">
    <div class="flex items-center justify-between">
      <div class="flex items-center gap-2">
        <UIcon :name="props.icon" />
        <span class="text-sm">{{ props.title }}</span>
      </div>

      <UButton
        icon="i-lucide-arrow-up-right"
        :aria-label="t('dashboard.viewStatDetails', { title: props.title })"
        color="neutral"
        variant="ghost"
        size="sm"
        @click="emit('viewDetails')"
      />
    </div>

    <div class="mt-6 flex items-end justify-between">
      <span class="text-3xl font-semibold">{{ props.value }}</span>
    </div>
  </UCard>
</template>

<script setup lang="ts">
import { useI18n } from "#imports";

const { t } = useI18n();

const props = withDefaults(
  defineProps<{
    icon: string;
    title: string;
    value: string | number;
  }>(),
  {},
);

const emit = defineEmits<{
  (e: "viewDetails"): void;
}>();
</script>

<style scoped></style>
