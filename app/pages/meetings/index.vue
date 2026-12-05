<template>
  <UPage>
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-2xl font-semibold">Meetings</h1>

        <p class="mt-1 text-sm text-muted">Manage project meetings</p>
      </div>
      <UButton
        label="Create meeting"
        class="w-full justify-center sm:w-auto cursor-pointer"
      />
    </div>
    <div class="flex flex-col gap-4 mt-8">
      <MeetingsCardCollapsible v-for="meeting in meetingsStore.meetings" :key="meeting.id" :meeting="meeting"/>

    </div>
  </UPage>
</template>

<script setup lang="ts">
import { useMeetings } from "~/composables/pages/useMeetings";
import { useMeetingsStore } from "~/stores/meetings";

const meetingsStore = useMeetingsStore()
const { firstLoadMeetings } = useMeetings();

await firstLoadMeetings();
</script>

<style scoped></style>
