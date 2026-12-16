<template>
  <UCard
    class="card-shadow"
    :ui="{
      header: 'lg:p-4 flex items-center justify-between',
      body: 'lg:p-4',
    }"
  >
    <template #header>
      <div class="flex items-center gap-2">
        <UIcon name="i-lucide-clipboard-list" />
        <span class="text-lg font-semibold">{{
          t("dashboard.upcomingDeadlines.title")
        }}</span>
      </div>
      <UButton
        icon="i-lucide-arrow-up-right"
        :aria-label="t('dashboard.upcomingDeadlines.viewTask')"
        color="neutral"
        variant="ghost"
        size="sm"
        @click="emit('scrollToTasks')"
      />
    </template>
    <template #default>
      <div
        v-if="tasks.length"
        class="flex h-full flex-col justify-between gap-4"
      >
        <div
          v-for="task in tasks"
          :key="task.id"
          class="rounded-lg bg-elevated p-3 flex items-center justify-between gap-4"
        >
          <div class="flex flex-col gap-2">
            <span>{{ task.title }}</span>
            <div class="flex gap-2 items-center">
              <span class="size-2 rounded-full bg-error" />
              <span v-if="task.endDate" class="text-sm text-neutral-500"
                >{{ formatDate(task.endDate) }}
              </span>
            </div>
          </div>
          <UButton
            icon="i-lucide-eye"
            class="rounded-full hover:bg-accented"
            color="neutral"
            variant="ghost"
            @click="navigateTo(`/tasks/${task.id}`)"
          />
        </div>
      </div>
      <div v-else class="flex justify-center">
        <span class="text-sm">{{
          t("dashboard.upcomingDeadlines.empty")
        }}</span>
      </div>
    </template>
  </UCard>
</template>

<script setup lang="ts">
import { useI18n } from "#imports";
import type { TasksModel } from "~/composables/api/useTasksApi/types";

defineProps<{
  tasks: TasksModel[];
}>();

const emit = defineEmits<{
  scrollToTasks: [];
}>();

const { t } = useI18n();
</script>

<style scoped></style>
