<template>
  <UCollapsible
    v-model:open="isOpen"
    class="overflow-hidden rounded-lg border border-default"
  >
    <div class="flex gap-3 items-center bg-elevated p-3 sm:gap-4 sm:p-4">
      <UIIndicator
        :indicator="!isDateExpired(meeting.endAt)"
        :tooltip="!isDateExpired(meeting.endAt) ? 'Upcoming' : 'Overdue'"
      />

      <div
        class="grid grid-cols-[40%_20%_40%] max-sm:flex max-sm:flex-col max-sm:gap-3 w-full"
      >
        <div class="flex flex-col gap-1">
          <span class="truncate leading-6 text-base font-bold sm:text-lg">
            {{ meeting.title }}
          </span>
          <div class="flex items-center gap-1">
            <UIcon name="i-lucide-folder-open-dot" />
            <span class="text-sm">{{ meeting.projectName }}</span>
          </div>
          <div class="flex items-center gap-1">
            <UIcon name="i-lucide-calendar-chevrons-right" />
            <span class="text-sm"
              >{{ formatDate(meeting.startAt) }} ·
              {{ formatTime(meeting.startAt) }} -
              {{ formatTime(meeting.endAt) }}</span
            >
          </div>
        </div>
        <div class="flex items-center">
          <UBadge
            :color="
              MEETING_STATUSES.SCHEDULED === meeting.status
                ? 'primary'
                : 'error'
            "
          >
            {{ firstLetterToUpperCase(meeting.status) }}
          </UBadge>
        </div>
        <div class="flex items-center gap-16 justify-between">
          <UAvatarGroup max="3">
            <UAvatar
              v-for="assignee in meeting.assignees"
              :key="assignee.id"
              :src="assignee.avatar || undefined"
              :alt="assignee.name"
              @click.stop="navigateTo(`/users/${assignee.id}`)"
            />
          </UAvatarGroup>

          <div class="flex items-center gap-1">
            <MeetingsEditModal
              :meeting="meeting"
              @updated="emit('meetingUpdated')"
            >
              <template #trigger>
                <UButton
                  v-if="authStore.user?.id === meeting.createdBy"
                  icon="i-lucide-edit"
                  variant="ghost"
                  color="neutral"
                  aria-label="Edit meeting"
                  class="rounded-full hover:bg-accented"
                  @click.stop
                />
              </template>
            </MeetingsEditModal>

            <UModal v-model:open="isDeleteModalOpen">
              <UButton
                v-if="authStore.user?.id === meeting.createdBy"
                icon="i-lucide-trash-2"
                variant="ghost"
                color="error"
                aria-label="Delete meeting"
                class="rounded-full hover:bg-accented"
                @click.stop
              />
              <template #content>
                <div class="p-5">
                  <h2 class="text-lg font-semibold">Delete meeting?</h2>
                  <p class="mt-2 text-sm text-muted">
                    This action cannot be undone.
                  </p>
                  <div class="mt-5 flex justify-end gap-2">
                    <UButton
                      label="Cancel"
                      color="neutral"
                      variant="outline"
                      @click="isDeleteModalOpen = false"
                    />
                    <UButton
                      label="Delete"
                      color="error"
                      :loading="isDeleting"
                      @click="onRemoveMeeting"
                    />
                  </div>
                </div>
              </template>
            </UModal>

            <UTooltip
              v-model:open="tooltipOpen"
              :text="copied ? 'Copied!' : 'Copy link'"
              :delay-duration="0"
            >
              <UButton
                :icon="copied ? 'i-lucide-copy-check' : 'i-lucide-copy'"
                class="rounded-full hover:bg-accented"
                color="neutral"
                variant="ghost"
                @click.stop="copyMeetingUrl(meeting.meetingUrl!)"
              />
            </UTooltip>
            <UButton
              :icon="isOpen ? 'i-lucide-chevron-up' : 'i-lucide-chevron-down'"
              variant="ghost"
              color="neutral"
              aria-label="Collapse meeting"
              class="rounded-full hover:bg-accented"
            />
          </div>
        </div>
      </div>
    </div>

    <template #content>
      <div class="border-t border-default bg-default p-3 sm:p-4 bg-elevated">
        <div class="flex flex-col gap-2">
          <span class="text-sm">Description:</span>
          <span class="text-sm text-neutral-500">{{
            meeting.description
          }}</span>
        </div>
        <USeparator class="dark:opacity-50 my-4" />
        <div class="flex flex-col gap-2">
          <span class="text-sm">Link:</span>
          <a
            :href="String(meeting.meetingUrl)"
            class="block max-w-60 truncate text-primary hover:underline"
            >{{ meeting.meetingUrl }}</a
          >
        </div>
        <USeparator class="dark:opacity-50 my-4" />
        <div class="flex items-start gap-4">
          <div v-if="getMeetingCreator">
            <span class="text-sm">Creator:</span>

            <div
              @click.stop="navigateTo(`/users/${getMeetingCreator.id}`)"
              class="group flex w-fit cursor-pointer items-center gap-2 rounded-lg p-1.5 transition-colors duration-200 hover:bg-elevated"
            >
              <UAvatar
                :key="getMeetingCreator.id"
                :src="getMeetingCreator.avatar || undefined"
                :alt="getMeetingCreator.name"
                size="lg"
                class="transition-transform duration-200 group-hover:scale-105"
              />
              <span
                class="text-sm font-semibold transition-colors duration-200 group-hover:text-primary"
              >
                {{ firstLetterToUpperCase(getMeetingCreator.name) }}
              </span>
            </div>
          </div>

          <div>
            <span class="text-sm">Project:</span>

            <div
              class="group flex w-fit cursor-pointer items-center gap-2 rounded-lg p-1.5 -ml-1.5 transition-colors duration-300 hover:bg-elevated"
              @click="navigateTo(`/projects/${meeting.projectId}`)"
            >
              <UIAppImage
                :src="meeting.projectImage"
                alt="Workly"
                image-size="h-9 w-9"
                placeholder-size="h-9 w-9"
                icon-size="h-5 w-5"
                shape="rounded"
                fallback-icon="i-lucide-image"
                class="transition-transform duration-200 group-hover:scale-105 group-hover:border-primary"
              />
              <span
                class="text-sm font-semibold transition-colors duration-200 group-hover:text-primary"
              >
                {{ meeting.projectName }}
              </span>
            </div>
          </div>
        </div>
        <USeparator class="dark:opacity-50 my-4" />
        <div class="flex flex-col gap-2">
          <span class="text-sm">Members:</span>
          <UAvatarGroup>
            <UAvatar
              v-for="assignee in meeting.assignees"
              :key="assignee.id"
              :src="assignee.avatar || undefined"
              :alt="assignee.name"
              @click.stop="navigateTo(`/users/${assignee.id}`)"
            />
          </UAvatarGroup>
        </div>
      </div>
    </template>
  </UCollapsible>
</template>

<script setup lang="ts">
import type { MeetingModel } from "~/composables/api/useMeetingsApi/types";
import { MEETING_STATUSES } from "~/constants/meetingStatuses";
import { useCardCollapsible } from "~/composables/components/meetings/useCardCollapsible";
import { useClipboard } from "@vueuse/core";
import { useAuthStore } from "~/stores/auth";

const props = defineProps<{
  meeting: MeetingModel;
}>();

const emit = defineEmits<{
  meetingUpdated: [];
}>();
const authStore = useAuthStore();
const { copy, copied } = useClipboard();
const tooltipOpen = ref(false);
const meetingRef = toRef(props, "meeting");
const {
  getMeetingCreator,
  isDeleting,
  isDeleteModalOpen,
  onRemoveMeeting,
} = useCardCollapsible(meetingRef, () => emit("meetingUpdated"));

async function copyMeetingUrl(url: string) {
  await copy(url);
  tooltipOpen.value = true;
}

const isOpen = ref(false);

</script>

<style scoped></style>
