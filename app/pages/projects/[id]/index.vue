<template>
  <UPage>
    <UBreadcrumb :items="getBreadcumbs()" />
    <div v-if="projectStore.project">
      <ProjectDetails
        :project="projectStore.project"
        :members="projectStore.projectMembers"
        :tasks="projectStore.projectTasks"
        @project-updated="reloadProject()"
        @tasks-updated="reloadProjectTasks()"
        class="mt-4"
      />
      <ProjectMembersTable
        :members="projectStore.projectMembers"
        :project-id="projectId"
        class="mt-4"
        @update-role="onUpdateMemberRole"
        @remove="triggerMemberRemove"
      />
      <TasksTasklistTable
        :tasks="projectStore.projectTasks"
        class="mt-4"
        @update-status="onUpdateTaskStatus"
        @edit-task="onEditTask"
        @delete="triggerTaskRemove"
      />
      <ProjectEditTask
        v-model:open="isTaskEditModalOpen"
        :project-members="projectStore.projectMembers"
        :task="projectStore.getTaskByTaskId"
        @updated="reloadProjectTasks()"
      />
      <UModal
        v-model:open="isMmeberRemoveModalOpen"
        title="Remove member"
        description="Are you sure you want to remove project member ?"
        :close="false"
        :dismissible="!isMemberRemoving"
      >
        <template #body="{ close }">
          <div class="flex items-center justify-between">
            <UButton
              label="Cancel"
              color="neutral"
              variant="outline"
              :disabled="isMemberRemoving"
              @click="close"
            />
            <UButton
              :loading="isMemberRemoving"
              label="Remove"
              color="neutral"
              @click="onRemoveProjectMember"
            />
          </div>
        </template>
      </UModal>

      <UModal
        v-model:open="isTaskRemoveModalOpen"
        title="Remove task"
        description="Are you sure you want to remove project task ?"
        :close="false"
        :dismissible="!isTaskRemoving"
      >
        <template #body="{ close }">
          <div class="flex items-center justify-between">
            <UButton
              label="Cancel"
              color="neutral"
              variant="outline"
              :disabled="isTaskRemoving"
              @click="close"
            />
            <UButton
              :loading="isTaskRemoving"
              label="Remove"
              color="neutral"
              @click="onRemoveTask"
            />
          </div>
        </template>
      </UModal>
    </div>
    <div v-else class="mt-8 flex items-center justify-center">
      <span class="text-3xl">No project found</span>
    </div>
  </UPage>
</template>

<script setup lang="ts">
import { useProjectStore } from "~/stores/project";
import { useProject } from "~/composables/pages/useProject";
import { useProjectMembers } from "~/composables/pages/useProject/useProjectMembers";
import { useProjectTasks } from "~/composables/pages/useProject/useProjectTasks";
import type { BreadcrumbItem } from "@nuxt/ui";

const route = useRoute();
const projectStore = useProjectStore();

const projectId = computed(() => route.params.id as string);

const { onFirstLoadProject, reloadProject } = useProject(projectId);

const {
  onLoadProjectMembers,
  reloadProjectMembers,
  onUpdateMemberRole,
  onRemoveProjectMember,
  triggerMemberRemove,
  isMmeberUpdating,
  isMemberRemoving,
  isMmeberRemoveModalOpen,
} = useProjectMembers(projectId);

const {
  onLoadProjectTasks,
  reloadProjectTasks,
  onUpdateTaskStatus,
  onRemoveTask,
  triggerTaskRemove,
  onEditTask,
  isTaskUpdating,
  isTaskRemoving,
  isTaskEditModalOpen,
  isTaskRemoveModalOpen,
} = useProjectTasks(projectId);

await Promise.all([
  onFirstLoadProject(),
  onLoadProjectMembers(),
  onLoadProjectTasks(),
]);

const getBreadcumbs = (): BreadcrumbItem[] => {
  return [
    {
      label: "Projects",
      icon: "i-lucide-folder",
      to: "/projects",
    },
    {
      label: projectStore.project?.name,
      icon: "i-lucide-file-text",
      to: `/projects/${projectId.value}`,
    },
  ];
};
</script>

<style scoped></style>
