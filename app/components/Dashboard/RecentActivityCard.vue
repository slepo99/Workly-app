<template>
  <UCard
    class="card-shadow flex flex-col"
    :ui="{
      header: 'lg:p-4 flex items-center justify-between',
      body: 'lg:p-4 flex-1',
    }"
  >
    <template #header>
      <div class="flex items-center gap-2">
        <UIcon name="i-lucide-clipboard-list" />
        <span class="text-lg font-semibold">{{
          t("dashboard.taskActivity.title")
        }}</span>
      </div>
      <UButton
        icon="i-lucide-arrow-up-right"
        :aria-label="t('dashboard.taskActivity.actions.viewDetails')"
        color="neutral"
        variant="ghost"
        size="sm"
        @click="navigateTo('/tasks')"
      />
    </template>
    <template #default>
      <div
        v-if="tasks.length"
        class="flex flex-row gap-4 max-sm:flex-col h-full"
      >
        <DashboardTaskCard
          v-for="task in tasks"
          :key="task.id"
          :task="task"
          class="w-full"
          @delete-task="triggerTaskRemove"
        />
        <UModal
          v-model:open="isTaskRemoveModalOpen"
          :title="t('dashboard.taskActivity.removeDialog.title')"
          :description="t('dashboard.taskActivity.removeDialog.description')"
          :close="false"
          :dismissible="!isTaskRemoving"
        >
          <template #body="{ close }">
            <div class="flex items-center justify-between">
              <UButton
                :label="t('dashboard.taskActivity.removeDialog.cancel')"
                color="neutral"
                variant="outline"
                :disabled="isTaskRemoving"
                @click="close"
              />
              <UButton
                :loading="isTaskRemoving"
                :label="t('dashboard.taskActivity.removeDialog.confirm')"
                color="neutral"
                @click="onRemoveTask"
              />
            </div>
          </template>
        </UModal>
      </div>
      <div v-else class="flex justify-center">
        <span class="text-sm">{{ t("dashboard.taskActivity.empty") }}</span>
      </div>
    </template>
  </UCard>
</template>

<script setup lang="ts">
import { useI18n } from "#imports";
import type { TasksModel } from "~/composables/api/useTasksApi/types";
import { useRecentActivityCard } from "~/composables/components/dashboard/useRecentActivityCard";

const { t } = useI18n();

defineProps<{
  tasks: TasksModel[];
}>();

const {
  onRemoveTask,
  triggerTaskRemove,
  isTaskRemoveModalOpen,
  isTaskRemoving,
} = useRecentActivityCard();
</script>

<style scoped></style>
