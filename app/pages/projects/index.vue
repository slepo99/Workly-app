<template>
  <UPage>
    <div class="flex flex-col gap-6">
      <div
        class="flex flex-col-reverse gap-5 sm:flex-row sm:items-start sm:justify-between"
      >
        <div>
          <h1 class="text-2xl font-semibold">Projects</h1>

          <p class="mt-1 text-sm text-muted">Manage and track your projects</p>

          <div class="mt-3 flex gap-4 text-sm text-muted">
            <span>Total: {{ projectsStore.total }}</span>
          </div>
        </div>

        <div
          class="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:items-center"
        >
          <UInput
            v-model="projectsStore.search"
            icon="i-lucide-search"
            size="lg"
            variant="soft"
            placeholder="Search project..."
            class="w-full sm:w-72"
            :ui="{
              base: 'rounded-full',
            }"
            @update:model-value="searchProjects"
          >
            <template v-if="projectsStore.search" #trailing>
              <UButton
                color="neutral"
                variant="link"
                size="sm"
                icon="i-lucide-circle-x"
                aria-label="Clear input"
                @click="clearSearchInput"
              />
            </template>
          </UInput>

          <USeparator
            v-if="canCreateProject"
            orientation="vertical"
            class="hidden h-10 sm:block"
          />

          <UButton
            v-if="canCreateProject"
            label="New project"
            icon="i-lucide-plus"
            color="secondary"
            class="w-full justify-center sm:w-auto"
            @click="triggerCreateProject"
          />
        </div>
      </div>

      <FilterButtons
        v-model="projectsStore.selectedStatus"
        :filters="getProjectStatuses"
        @change="filterProjectsStatus"
      />
    </div>

    <div
      class="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
    >
      <ProjectsCardNew
        v-if="canCreateProject && projectsStore.page === 1"
        @click="triggerCreateProject"
      />

      <template v-if="isProjectsLoading">
        <ProjectsSkeletonsCardSkeleton v-for="n in skeletonCount" :key="n" />
      </template>

      <template v-else>
        <ProjectsCard
          v-for="project in projectsStore.projects"
          :key="project.id"
          :project
        />
      </template>
    </div>

    <div
      v-if="!isProjectsLoading && !projectsStore.projects.length"
      class="mt-8 flex items-center justify-center"
    >
      <span class="text-3xl">No projects found</span>
    </div>

    <ProjectsNewProjectModal
      v-if="isCreateProjectPopup"
      v-model:open="isCreateProjectPopup"
    />

    <div class="mt-8 flex w-full items-center justify-center">
      <UPagination
        v-if="projectsStore.projects.length"
        v-model:page="projectsStore.page"
        :items-per-page="PROJECTS_PAGINATION.LIMIT"
        :total="projectsStore.total"
        @update:page="updateProjectsPage"
      />
    </div>
  </UPage>
</template>

<script setup lang="ts">
//todo: implement search and page state in to page route

import { useProjectsStore } from "~/stores/projects";
import { PROJECTS_PAGINATION } from "~/constants/api";
import { useProjects } from "~/composables/pages/useProjects";
import { useStatuses } from "~/composables/useStatuses";

const projectsStore = useProjectsStore();

const {
  searchProjects,
  updateProjectsPage,
  firstLoadProjects,
  filterProjectsStatus,
  clearSearchInput,
  triggerCreateProject,
  isCreateProjectPopup,
  isProjectsLoading,
} = useProjects();

const { getProjectStatuses } = useStatuses();

const { isManagement: canCreateProject } = usePermissions();

const skeletonCount = computed(() =>
  projectsStore.page === 1 && canCreateProject.value
    ? PROJECTS_PAGINATION.LIMIT - 1
    : PROJECTS_PAGINATION.LIMIT,
);

const paginationTotal = computed(
  () => projectsStore.total + (canCreateProject.value ? 1 : 0),
);

await firstLoadProjects();
</script>

<style scoped></style>
