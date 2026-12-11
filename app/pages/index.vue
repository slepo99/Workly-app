<template>
  <UPage>
    <div class="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
      <DashboardStatCard
        :icon="'i-lucide-clipboard-list'"
        :title="t('dashboard.statCard.totalTasks')"
        :value="dashboardStore.stats.totalTasks"
        @view-details="navigateTo('/tasks')"
      />
      <!-- <DashboardSkeletonsStatCardSkeleton v-else /> -->
      <DashboardStatCard
        :icon="'i-lucide-clipboard-list'"
        :title="t('dashboard.statCard.totalProjects')"
        :value="dashboardStore.stats.totalProjects"
        @view-details="navigateTo('/projects')"
      />
      <DashboardStatCard
        :icon="'i-lucide-clipboard-list'"
        :title="t('dashboard.statCard.totalEmployee')"
        :value="dashboardStore.stats.totalUsers"
        @view-details="navigateTo('/users')"
      />
      <DashboardStatCard
        :icon="'i-lucide-clipboard-list'"
        :title="t('dashboard.statCard.tasksComplited')"
        :value="dashboardStore.stats.completedTasks"
        @view-details="navigateTo('/tasks')"
      />
    </div>
    <div class="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
      <DashboardRecentActivityCard
        :tasks="dashboardStore.recentTasks"
        class="sm:col-span-2"
      />
      <DashboardDeadlinesCard
        :tasks="dashboardStore.upcomingDeadlines"
        @scroll-to-tasks="scrollToTasks"
      />
      <DashboardUpcomingMeetingCard :meeting="dashboardStore.upcomingMeeting" />
      <!-- <DashboardSkeletonsDeadlinesCardSkeleton/>
    <DashboardSkeletonsUpcomingMeetingsCardSkeleton/>
    <DashboardSkeletonsRecentActivityCardSkeleton/> -->
    </div>
    <div id="tasks" ref="tasks" class="my-6">
      <TasksTable :tasks="dashboardStore.tasksList" view-mode />
    </div>
  </UPage>
</template>

<script lang="ts" setup>
import { useI18n } from "vue-i18n";
import { useDashboardStore } from "~/stores/dashboard";
import { useDashboard } from "~/composables/pages/useDashboard";

const { t } = useI18n();

useAppSeo({
  title: () => t("navigation.dashboard"),

  description: () => t("header.subtitle"),
});
const dashboardStore = useDashboardStore();

const { loadDashboard } = useDashboard();

const tasksRef = useTemplateRef<HTMLElement>("tasks");

function scrollToTasks() {
  tasksRef.value?.scrollIntoView({
    behavior: "smooth",
    block: "start",
  });
}

await loadDashboard();
</script>

<style></style>
