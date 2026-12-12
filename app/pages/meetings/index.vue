<template>
  <UPage>
    <div
      class="flex items-center justify-between max-sm:flex-col max-sm:items-start max-sm:gap-2"
    >
      <div>
        <h1 class="text-2xl font-semibold">{{ t("meetings.page.title") }}</h1>

        <p class="mt-1 text-sm text-muted">{{ t("meetings.page.subtitle") }}</p>
      </div>
      <MeetingsCreateModal @updated="onLoadMeetings()">
        <template #trigger>
          <UButton
            :label="t('meetings.page.create')"
            class="w-full justify-center sm:w-auto cursor-pointer"
          />
        </template>
      </MeetingsCreateModal>
    </div>

    <div v-if="isMeetingsLoading" class="flex flex-col gap-4 mt-8">
      <MeetingsSkeletonsCardCollapsible
        v-for="value in MEETINGS_PAGINATION.LIMIT"
        :key="value"
      />
    </div>

    <div
      v-else-if="meetingsStore.meetings.length"
      class="flex flex-col gap-4 mt-8"
    >
      <MeetingsCardCollapsible
        v-for="meeting in meetingsStore.meetings"
        :key="meeting.id"
        :meeting="meeting"
      />
    </div>
    <div v-else class="mt-8 flex items-center justify-center">
      <span class="text-3xl">{{ t("meetings.page.empty") }}</span>
    </div>
    <div
      v-if="
        meetingsStore.meetings.length &&
        meetingsStore.total > MEETINGS_PAGINATION.LIMIT
      "
      class="w-full flex items-center justify-center mt-8"
    >
      <UPagination
        v-model:page="meetingsStore.page"
        :items-per-page="MEETINGS_PAGINATION.LIMIT"
        :total="meetingsStore.total"
        @update:page="onLoadMeetings"
      />
    </div>
  </UPage>
</template>

<script setup lang="ts">
import { useMeetings } from "~/composables/pages/useMeetings";
import { useMeetingsStore } from "~/stores/meetings";
import { MEETINGS_PAGINATION } from "~/constants/api";

const { t } = useI18n();

useAppSeo({
  title: () => t("meetings.page.title"),

  description: () => t("meetings.page.subtitle"),
});
const meetingsStore = useMeetingsStore();
const { firstLoadMeetings, onLoadMeetings, isMeetingsLoading } = useMeetings();

await firstLoadMeetings();
</script>

<style scoped></style>
