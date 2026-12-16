<template>
  <div
    class="card-shadow flex flex-col gap-4 rounded-xl bg-elevated p-3 sm:p-4 lg:gap-6 lg:p-6"
  >
    <div class="flex flex-col gap-4 md:flex-row lg:gap-6">
      <div
        class="flex aspect-video w-full shrink-0 items-center justify-center overflow-hidden rounded-xl bg-muted md:aspect-auto md:h-40 md:w-60"
      >
        <img
          v-if="project.image"
          :src="project.image"
          :alt="project.name"
          class="h-full w-full object-cover"
        />

        <div
          v-else
          class="flex h-full w-full items-center justify-center rounded-xl border border-dashed border-neutral-300 text-muted dark:border-neutral-600"
        >
          <UIcon name="i-lucide-image" class="size-8" />
        </div>
      </div>

      <div
        class="flex min-w-0 flex-1 flex-col gap-4 xl:flex-row xl:items-start xl:justify-between xl:gap-6"
      >
        <div class="flex min-w-0 flex-1 flex-col gap-3">
          <div class="flex flex-wrap items-center gap-x-3 gap-y-2">
            <span
              class="min-w-0 max-w-full text-xl font-semibold [overflow-wrap:anywhere] sm:text-2xl"
            >
              {{ project.name }}
            </span>

            <UBadge
              :color="getProjectStatusColor(project.status)"
              size="lg"
              class="shrink-0"
            >
              {{ getProjectStatusLabel(project.status) }}
            </UBadge>
          </div>

          <p
            class="text-base whitespace-normal text-neutral-500 [overflow-wrap:anywhere]"
          >
            {{ project.description }}
          </p>
        </div>

        <div
          v-if="isManagement"
          class="grid w-full grid-cols-2 gap-2 sm:flex sm:w-auto sm:flex-wrap xl:shrink-0"
        >
          <ProjectEditModal
            :project="props.project"
            @updated="emits('projectUpdated')"
          >
            <template #trigger>
              <UButton
                class="min-w-0 justify-center !bg-transparent !text-primary hover:!bg-primary/10"
                variant="outline"
                icon="i-lucide-edit-2"
              >
                {{ t("project.actions.edit") }}
              </UButton>
            </template>
          </ProjectEditModal>

          <TaskCreateModal
            :project-members="props.members"
            :project="props.project"
            @updated="emits('tasksUpdated')"
          >
            <template #trigger>
              <UButton
                :label="t('project.actions.createTask')"
                icon="i-lucide-plus"
                color="secondary"
                class="min-w-0 cursor-pointer justify-center"
              />
            </template>
          </TaskCreateModal>

          <UButton
            :label="t('project.actions.delete')"
            icon="i-lucide-trash-2"
            color="error"
            variant="outline"
            class="col-span-2 min-w-0 justify-center sm:col-span-1"
            @click="emits('deleteProject')"
          />
        </div>
      </div>
    </div>

    <USeparator />

    <div class="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
      <UISmallStat class="min-w-0 w-full">
        <template #icon>
          <UIcon name="i-lucide-calendar" class="text-xl" />
        </template>
        <template #title>{{ t("project.details.createdAt") }}</template>
        <template #value>
          {{ formatDateShort(project.createdAt) }}
        </template>
      </UISmallStat>

      <UISmallStat class="min-w-0 w-full">
        <template #icon>
          <UIcon name="i-lucide-clock" class="text-xl" />
        </template>
        <template #title>{{ t("project.details.updatedAt") }}</template>
        <template #value>
          {{ formatDateShort(project.updatedAt) }}
        </template>
      </UISmallStat>

      <UISmallStat class="min-w-0 w-full">
        <template #icon>
          <UIcon name="i-lucide-clipboard-check" class="text-2xl" />
        </template>
        <template #title>{{ t("project.details.totalTasks") }}</template>
        <template #value>{{ props.tasks.length }}</template>
      </UISmallStat>

      <UISmallStat class="min-w-0 w-full">
        <template #icon>
          <UIcon name="i-lucide-circle-check" class="text-2xl" />
        </template>
        <template #title>{{ t("project.details.completedTasks") }}</template>
        <template #value>
          {{ getComplitedTasks }}
        </template>
      </UISmallStat>

      <UISmallStat class="min-w-0 w-full">
        <template #icon>
          <UIRoundedProgress :percent="getTaskCompletionRate" size="24" />
        </template>
        <template #title>{{ t("project.details.completionRate") }}</template>
        <template #value>{{ getTaskCompletionRate }}%</template>
      </UISmallStat>

      <UISmallStat class="min-w-0 w-full">
        <template #icon>
          <UIcon name="i-lucide-users" class="text-2xl" />
        </template>
        <template #title>{{ t("project.details.members") }}</template>
        <template #value>{{ props.members.length }}</template>
      </UISmallStat>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { ProjectModel } from "~/composables/api/useProjectsApi/types";
import type { ProjectMemberModel } from "~/composables/api/useProjectMembersApi/types";
import { useStatuses } from "~/composables/useStatuses";
import type { TasksModel } from "~/composables/api/useTasksApi/types";
import { useDetails } from "~/composables/components/project/useDetails";

const props = defineProps<{
  project: ProjectModel;
  members: ProjectMemberModel[];
  tasks: TasksModel[];
}>();

const { t } = useI18n();

const emits = defineEmits<{
  (e: "projectUpdated" | "tasksUpdated" | "deleteProject"): void;
}>();

const refTasks = toRef(props, "tasks");

const { isManagement } = usePermissions();
const { getProjectStatusLabel, getProjectStatusColor } = useStatuses();
const { getComplitedTasks, getTaskCompletionRate } = useDetails(refTasks);
</script>

<style scoped></style>
