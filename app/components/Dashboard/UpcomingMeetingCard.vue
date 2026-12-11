<template>
  <UCard
    class="card-shadow"
    :ui="{
      header: 'lg:p-4 flex items-center justify-between',
      body: 'lg:p-4',
      footer: 'lg:p-4',
    }"
  >
    <template #header>
      <div class="flex items-center gap-2">
        <UIcon name="i-lucide-calendar" />
        <span class="text-lg font-semibold">{{
          t("dashboard.upcomingMeeting.title")
        }}</span>
      </div>
      <UButton
        icon="i-lucide-arrow-up-right"
        :aria-label="t('dashboard.upcomingMeeting.viewDetails')"
        color="neutral"
        variant="ghost"
        size="sm"
        @click="navigateTo('/meetings')"
      />
    </template>
    <template #default>
      <div v-if="meeting" class="rounded-lg bg-elevated p-3">
        <div class="flex gap-2 items-center">
          <span class="size-2 rounded-full bg-success" />
          <span class="text-md">{{ meeting.title }}</span>
        </div>
        <div class="flex gap-2 items-center mt-2">
          <UIcon name="i-lucide-calendar" class="mr-1" />
          <span class="text-sm text-neutral-500">{{
            formatDateRange(
              meeting.startAt,
              meeting.endAt,
              locale === "uk" ? "uk-UA" : "en-US",
            )
          }}</span>
        </div>
        <div class="flex mt-2">
          <span class="text-sm text-neutral-500 line-clamp-2">{{
            meeting.description
          }}</span>
        </div>
        <UButton
          variant="ghost"
          color="neutral"
          class="bg-pink-400/70 hover:bg-pink-500/70 cursor-pointer justify-center w-full mt-4 mb-4"
          @click="navigateTo('/meetings')"
        >
          {{ t("dashboard.upcomingMeeting.viewDetails") }}
        </UButton>
        <UAvatarGroup max="3">
          <UAvatar
            v-for="participant in 6"
            :key="participant"
            src="https://github.com/benjamincanac.png"
            :alt="t('dashboard.upcomingMeeting.participantAlt')"
          />
        </UAvatarGroup>
      </div>
      <div v-else class="flex justify-center">
        <span class="text-sm">{{ t("dashboard.upcomingMeeting.empty") }}</span>
      </div>
    </template>
    <template v-if="meeting" #footer>
      <div class="rounded-lg bg-elevated p-3 flex flex-col gap-2">
        <UButton
          class="w-full bg-blue-500 hover:bg-blue-600 cursor-pointer justify-center"
          variant="ghost"
          color="neutral"
          :to="String(meeting.meetingUrl)"
          target="_blank"
        >
          {{ t("dashboard.upcomingMeeting.joinCall") }}
        </UButton>
      </div>
    </template>
  </UCard>
</template>

<script setup lang="ts">
import { useI18n } from "#imports";
import type { MeetingModel } from "~/composables/api/useMeetingsApi/types";

defineProps<{
  meeting: MeetingModel | null;
}>();

const { t, locale } = useI18n();
</script>

<style scoped></style>
