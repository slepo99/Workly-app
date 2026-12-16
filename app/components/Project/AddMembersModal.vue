<template>
  <UModal
    v-model:open="isOpen"
    :title="t('project.members.add.title')"
    @enter="loadUsers"
  >
    <UButton
      :label="t('project.members.add.button')"
      icon="i-lucide-plus"
      color="secondary"
      class="min-w-0 cursor-pointer justify-center"
    />

    <template #body>
      <UListbox
        v-model="selectedUsers"
        :items="getUsersList || []"
        :loading="isLoading"
        value-key="value"
        :filter-fields="['label', 'email']"
        filter
        multiple
        class="w-full"
      >
        <template #item-label="{ item }">
          <div class="flex items-center justify-start">
            <span>{{ item.label }}</span>
            &nbsp;&mdash;&nbsp;
            <span class="text-muted">
              {{ item.email }}
            </span>
          </div>
        </template>
      </UListbox>
      <div class="flex flex-col gap-2 pt-2 sm:flex-row sm:justify-between mt-4">
        <UButton
          type="button"
          color="neutral"
          variant="outline"
          class="w-full justify-center sm:w-auto"
          @click="isOpen = false"
        >
          {{ t("project.members.add.cancel") }}
        </UButton>

        <UButton
          icon="i-lucide-save"
          class="w-full justify-center sm:w-auto"
          :loading="isSaving"
          @click="addMembersToProject"
        >
          {{ t("project.members.add.save") }}
        </UButton>
      </div>
    </template>
  </UModal>
</template>

<script setup lang="ts">
import { useProjectAddMembers } from "~/composables/components/project/useProjectAddMembers";

const props = defineProps<{
  projectId: string;
}>();

const { t } = useI18n();

const projectId = toRef(props, "projectId");

const {
  getUsersList,
  isLoading,
  isOpen,
  loadUsers,
  isSaving,
  selectedUsers,
  addMembersToProject,
} = useProjectAddMembers(projectId);
</script>
