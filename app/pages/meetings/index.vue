<template>
  <UPage>
    <div
      class="flex items-center justify-between max-sm:flex-col max-sm:items-start max-sm:gap-2"
    >
      <div>
        <h1 class="text-2xl font-semibold">Meetings</h1>

        <p class="mt-1 text-sm text-muted">Manage project meetings</p>
      </div>
      <MeetingsCreateModal @updated="onLoadMeetings()">
        <template #trigger>
          <UButton
            label="Create meeting"
            class="w-full justify-center sm:w-auto cursor-pointer"
          />
        </template>
      </MeetingsCreateModal>
    </div>
    <div class="flex flex-col gap-4 mt-8">
      <MeetingsCardCollapsible
        v-for="meeting in meetingsStore.meetings"
        :key="meeting.id"
        :meeting="meeting"
        @meeting-updated="onLoadMeetings(meetingsStore.page)"
      />
    </div>
    <div class="w-full flex items-center justify-center mt-8">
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

const meetingsStore = useMeetingsStore();
const { firstLoadMeetings, onLoadMeetings } = useMeetings();

await firstLoadMeetings();
</script>

<style scoped></style>
