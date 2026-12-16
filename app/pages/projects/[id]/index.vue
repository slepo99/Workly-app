<template>
  <UPage>
    <UBreadcrumb :items="getBreadcrumbs()" />
    <div v-if="projectStore.project">
      <ProjectDetails
        :project="projectStore.project"
        :members="projectStore.projectMembers"
        :tasks="projectStore.projectTasks"
        class="mt-4"
        @project-updated="reloadProject()"
        @tasks-updated="reloadProjectTasks()"
        @delete-project="isProjectDeleteModalOpen = true"
      />
      <UModal
        v-model:open="isProjectDeleteModalOpen"
        :title="t('project.delete.title')"
        :description="
          t('project.delete.description', { name: projectStore.project.name })
        "
        :close="false"
        :dismissible="!isProjectRemoving"
      >
        <template #body>
          <div class="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <UButton
              :label="t('project.delete.cancel')"
              color="neutral"
              variant="outline"
              class="w-full sm:w-auto"
              :disabled="isProjectRemoving"
              @click="isProjectDeleteModalOpen = false"
            />
            <UButton
              :label="t('project.delete.confirm')"
              color="error"
              class="w-full sm:w-auto"
              :loading="isProjectRemoving"
              @click="onDeleteProject"
            />
          </div>
        </template>
      </UModal>
      <ProjectMembersTable
        :members="projectStore.projectMembers"
        :project-id="projectId"
        class="mt-4"
        @update-role="onUpdateMemberRole"
        @remove="triggerMemberRemove"
      />
      <TasksTable
        :tasks="projectStore.projectTasks"
        class="mt-4"
        @update-status="onUpdateTaskStatus"
        @edit-task="onEditTask"
        @delete="triggerTaskRemove"
      />
      <TaskEditModal
        v-model:open="isTaskEditModalOpen"
        :task="projectStore.getTaskByTaskId"
        @updated="reloadProjectTasks()"
      />
      <UModal
        v-model:open="isMmeberRemoveModalOpen"
        :title="t('project.members.removeDialog.title')"
        :description="t('project.members.removeDialog.description')"
        :close="false"
        :dismissible="!isMemberRemoving"
      >
        <template #body="{ close }">
          <div class="flex items-center justify-between">
            <UButton
              :label="t('project.members.removeDialog.cancel')"
              color="neutral"
              variant="outline"
              :disabled="isMemberRemoving"
              @click="close"
            />
            <UButton
              :loading="isMemberRemoving"
              :label="t('project.members.removeDialog.confirm')"
              color="neutral"
              @click="onRemoveProjectMember"
            />
          </div>
        </template>
      </UModal>

      <UModal
        v-model:open="isTaskRemoveModalOpen"
        :title="t('project.tasks.removeDialog.title')"
        :description="t('project.tasks.removeDialog.description')"
        :close="false"
        :dismissible="!isTaskRemoving"
      >
        <template #body="{ close }">
          <div class="flex items-center justify-between">
            <UButton
              :label="t('project.tasks.removeDialog.cancel')"
              color="neutral"
              variant="outline"
              :disabled="isTaskRemoving"
              @click="close"
            />
            <UButton
              :loading="isTaskRemoving"
              :label="t('project.tasks.removeDialog.confirm')"
              color="neutral"
              @click="onRemoveTask"
            />
          </div>
        </template>
      </UModal>
    </div>
    <div v-else class="mt-8 flex items-center justify-center">
      <span class="text-3xl">{{ t("project.empty") }}</span>
    </div>
  </UPage>
</template>

<script setup lang="ts">
import { useProjectStore } from "~/stores/project";
import { useProject } from "~/composables/pages/useProject";
import { useProjectMembers } from "~/composables/pages/useProject/useProjectMembers";
import { useProjectTasks } from "~/composables/pages/useProject/useProjectTasks";
import type { BreadcrumbItem } from "@nuxt/ui";

const { t } = useI18n();

useAppSeo({
  title: () => t("projects.page.title"),

  description: () => t("projects.page.subtitle"),
});

const route = useRoute();
const projectStore = useProjectStore();

const projectId = computed(() => route.params.id as string);

const {
  onFirstLoadProject,
  reloadProject,
  onDeleteProject,
  isProjectDeleteModalOpen,
  isProjectRemoving,
} = useProject(projectId);

const {
  onLoadProjectMembers,
  onUpdateMemberRole,
  onRemoveProjectMember,
  triggerMemberRemove,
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
  isTaskRemoving,
  isTaskEditModalOpen,
  isTaskRemoveModalOpen,
} = useProjectTasks(projectId);

await Promise.all([
  onFirstLoadProject(),
  onLoadProjectMembers(),
  onLoadProjectTasks(),
]);

const getBreadcrumbs = (): BreadcrumbItem[] => {
  return [
    {
      label: t("project.breadcrumb.projects"),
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
