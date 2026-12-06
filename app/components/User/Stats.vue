<template>
  <div class="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-6">
    <UISmallStat class="min-w-0 w-full">
      <template #icon>
        <UIcon name="i-lucide-clipboard-list" class="text-xl" />
      </template>
      <template #title>Active tasks</template>
      <template #value> {{ stats.activeTasks }}</template>
    </UISmallStat>
    <UISmallStat class="min-w-0 w-full">
      <template #icon>
        <UIcon name="i-lucide-square-check" class="text-xl" />
      </template>
      <template #title>Completed</template>
      <template #value> {{ stats.completedTasks }} </template>
    </UISmallStat>
    <UISmallStat class="min-w-0 w-full">
      <template #icon>
        <UIcon name="i-lucide-clipboard-clock" class="text-xl" />
      </template>
      <template #title>Pending</template>
      <template #value> {{ stats.pendingTasks }} </template>
    </UISmallStat>

    <UISmallStat class="min-w-0 w-full">
      <template #icon>
        <UIcon name="i-lucide-folder-kanban" class="text-xl" />
      </template>
      <template #title>Projects</template>
      <template #value> {{ stats.proejctsCount }} </template>
    </UISmallStat>
    <UISmallStat class="min-w-0 w-full">
      <template #icon>
        <UIcon name="i-lucide-sticky-notes" class="text-xl" />
      </template>
      <template #title>Tasks</template>
      <template #value> {{ stats.totalTasks }} </template>
    </UISmallStat>
    <UISmallStat class="min-w-0 w-full">
      <template #icon>
        <UIcon name="i-lucide-percent" class="text-xl" />
      </template>
      <template #title>Completion rate</template>
      <template #value> {{ stats.tasksCompletitionRate }} </template>
    </UISmallStat>
  </div>
</template>

<script setup lang="ts">
import type { UserPersonalStatsModel } from "~/composables/api/useUsersApi/types";
const props = defineProps<{
  stats: UserPersonalStatsModel;
}>();
</script>

<style scoped></style>
