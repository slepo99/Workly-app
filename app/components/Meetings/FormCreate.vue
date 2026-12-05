<template>
  <UForm :state="form" :schema="schema" class="flex flex-col gap-4" @submit="emit('createMeeting')">
    <UFormField label="Task title" name="title" required>
      <UInput v-model="form.title" placeholder="Task name" class="w-full" />
    </UFormField>

    <UFormField label="Description" name="description">
      <UTextarea
        v-model="form.description"
        placeholder="Task description"
        autoresize
        class="w-full"
      />
    </UFormField>
    <UFormField label="Meeting url" name="meetingUrl" required>
      <UInput
        v-model="form.meetingUrl"
        placeholder="Meeting url"
        class="w-full"
      />
    </UFormField>

    <UFormField label="Date range"  required>
      <UIRangeDatePicker v-model="meetingDates" />
    </UFormField>

    <UFormField label="Status" name="status" >
      <USelect
        v-model="form.status"
        :items="selectStatusItems"
        value-key="value"
        label-key="label"
        class="w-full"
      />
    </UFormField>

          <UFormField label="Available projects" name="projectId" required>
      <USelectMenu
        v-model="form.projectId"
        :items="selectAvailableProjects"
        value-key="id"
        label-key="name"
        placeholder="Select project"
        class="w-full"
        @update:model-value="(value) => emit('projectChange', value)"
      />
    </UFormField>
      <UFormField label="Meeting assignees" name="assigneeIds">
      <USelectMenu
        v-model="form.assigneeIds"
        :items="selectMembersItems"
        :disabled="!form.projectId?.length"
        multiple
        value-key="value"
        label-key="label"
        placeholder="Select assignees"
        class="w-full"
        
      />
    </UFormField>
    <!-- 
    <UFormField label="Status" name="status" required>
      <USelect
        v-model="form.status"
        :items="selectStatusItems"
        value-key="value"
        label-key="label"
        class="w-full"
      />
    </UFormField> -->

    <!-- <UFormField label="Task assignees" name="assigneeIds">
      <USelectMenu
        v-model="form.assigneeIds"
        :items="selectMembersItems"
        multiple
        value-key="value"
        label-key="label"
        placeholder="Select assignees"
        class="w-full"
      />
    </UFormField> -->
    <!-- 
    <UFormField label="Date range" name="dateRange">
      <UIRangeDatePicker v-model="taskDates" />
    </UFormField> -->

    <div class="flex flex-col gap-2 pt-2 sm:flex-row sm:justify-end">
      <UButton
        type="button"
        color="neutral"
        variant="outline"
        class="w-full justify-center sm:w-auto"
        :disabled="isSaving"
        @click="emit('closeModal')"
      >
        Cancel
      </UButton>

      <UButton
        type="submit"
        icon="i-lucide-save"
        class="w-full justify-center sm:w-auto"
        :loading="isSaving"
        :disabled="isSaving"
      >
        Save
      </UButton>
    </div>
  </UForm>
</template>

<script setup lang="ts">
import type { ZodType } from "zod";
import type { MeetingCreateeModel } from "~/composables/api/useMeetingsApi/types";
import type { AvailableProjectsModel } from "~/composables/api/useProjectsApi/types";

withDefaults(
  defineProps<{
    form: MeetingCreateeModel;
    schema: ZodType;
    isSaving?: boolean;
    selectStatusItems: {
      label: string;
      value: MeetingCreateeModel["status"];
    }[];
    selectAvailableProjects: AvailableProjectsModel[]
    selectMembersItems: {
      label: string;
      value: string;
      avatar?: {
        src: string;
        alt: string;
      };
    }[];
  }>(),
  {
    isSaving: false,
  },
);

const meetingDates = defineModel<{
  start: string;
  end: string;
}>("meetingDates", { required: true });

const emit = defineEmits<{
  closeModal: [];
  createMeeting: [];
  projectChange: [projectId: string];
}>();
</script>

<style scoped></style>
