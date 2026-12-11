<template>
  <div class="flex items-center gap-3">
    <UTextarea
      v-model="comment"
      :placeholder="t('tasks.detail.commentPlaceholder')"
      :rows="1"
      :maxrows="4"
      autoresize
      :disabled="isLoading"
      class="w-full"
      :ui="{
        base: 'min-h-[30px] bg-elevated',
      }"
      @keydown.enter.exact.prevent="sendComment"
    />

    <!-- <UButton
      :icon="isLoading ? 'i-lucide-loader-circle' : 'i-lucide-send'"
      :loading="isLoading"
      :disabled="isLoading"
      class="group shrink-0 bg-elevated cursor-pointer"
      color="neutral"
      :ui="{
        leadingIcon: 'text-neutral-500 group-hover:text-black',
      }"
      @click="sendComment"
    /> -->

    <UButton
      :icon="isLoading ? 'i-lucide-loader-circle' : 'i-lucide-send'"
      :disabled="isLoading"
      class="group shrink-0 cursor-pointer disabled:opacity-100"
      :class="
        isLoading
          ? '!bg-elevated hover:!bg-elevated active:!bg-elevated disabled:!bg-elevated'
          : 'bg-elevated hover:bg-gray-100 active:bg-elevated'
      "
      color="neutral"
      variant="ghost"
      :ui="{
        leadingIcon: isLoading
          ? 'text-neutral-500 animate-spin'
          : 'text-neutral-500 group-hover:text-black group-active:text-neutral-500',
      }"
      @click="sendComment"
    />
  </div>
</template>

<script setup lang="ts">
import { ref } from "vue";

const props = defineProps<{
  isLoading: boolean;
}>();

const { t } = useI18n();

const emit = defineEmits<{
  send: [comment: string];
}>();

const comment = ref("");

function sendComment() {
  if (props.isLoading) return;

  const value = comment.value.trim();

  if (!value) return;

  emit("send", value);
  comment.value = "";
}
</script>
<style scoped></style>
