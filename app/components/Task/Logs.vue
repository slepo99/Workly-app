<template>
  <div class="relative">
    <span class="text-lg font-semibold">{{
      t("tasks.detail.activity.heading")
    }}</span>
    <UCard
      ref="activityCard"
      class="max-h-[500px] overflow-y-auto activity-scroll mt-4 card-shadow"
      :ui="{
        body: 'space-y-2 sm:p-4',
      }"
    >
      <UCard
        v-for="value in taskActivity"
        :key="value.id"
        class="card-shadow bg-elevated"
        :ui="{
          header: 'sm:p-2 flex items-center justify-between',
          body: 'sm:p-2',
        }"
      >
        <div class="flex items-center gap-3">
          <UAvatar
            :src="value.user.avatar || undefined"
            :alt="value.user.name"
            size="lg"
            class="transition-transform duration-200 hover:scale-105 cursor-pointer"
          />

          <div class="flex min-w-0 flex-1 flex-col gap-1">
            <div
              class="flex flex-col sm:flex-row sm:items-center justify-between"
            >
              <span class="text-sm font-semibold">
                {{ firstLetterToUpperCase(value.user.name) }}
              </span>

              <span class="text-sm text-neutral-500 line-clamp-2 truncate">
                {{ formatDateLong(value.createdAt) }}
              </span>
            </div>

            <span class="break-words text-sm leading-relaxed text-muted">
              {{ getActivityMessage(value) }}
            </span>
          </div>
        </div>
      </UCard>
    </UCard>

    <UButton
      icon="i-lucide-arrow-down"
      color="neutral"
      variant="outline"
      size="sm"
      class="absolute bottom-3 right-3 rounded-full"
      :disabled="!taskActivity.length"
      @click="scrollToBottom"
    />
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUpdated } from "vue";
import type { TaskActivityModel } from "~/stores/task/types";

const { t } = useI18n();

function getActivityMessage(activity: TaskActivityModel) {
  const params = { ...activity.messageParams };

  if (activity.messageKey === "tasks.detail.activity.status") {
    for (const key of ["oldValue", "newValue"] as const) {
      const statusKey =
        params[key] === "in_progress" ? "inProgress" : params[key];

      if (
        ["cancelled", "completed", "inProgress", "pending"].includes(statusKey)
      ) {
        params[key] = t(`tasks.statuses.${statusKey}`);
      }
    }
  }

  return t(activity.messageKey, params);
}

defineProps<{
  taskActivity: TaskActivityModel[];
}>();

const activityCard = useTemplateRef("activityCard");

function scrollToBottom() {
  const element = activityCard.value?.$el;

  if (!element) return;

  element.scrollTo({
    top: element.scrollHeight,
    behavior: "smooth",
  });
}

onMounted(() => {
  const element = activityCard.value?.$el;

  if (element) {
    element.scrollTop = element.scrollHeight;
  }
});

onUpdated(() => {
  scrollToBottom();
});
</script>

<style scoped>
.activity-scroll {
  scrollbar-width: none;
}

.activity-scroll::-webkit-scrollbar {
  display: none;
}
</style>
