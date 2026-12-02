<template>
  <div class="relative">
    <span class="text-lg font-semibold">Task activity</span>
    <UCard
      ref="activityCard"
      class="max-h-[500px] overflow-y-auto activity-scroll mt-4 card-shadow"
      :ui="{
        body: 'space-y-2 sm:p-4',
      }"
    >
      <UCard
        v-for="value in taskActivity"
        :key="value.id"
        class="card-shadow bg-elevated"
        :ui="{
          header: 'sm:p-2 flex items-center justify-between',
          body: 'sm:p-2',
        }"
      >
        <div class="flex items-center gap-3">
          <UAvatar
            :src="value.user.avatar || undefined"
            :alt="value.user.name"
            size="lg"
            class="transition-transform duration-200 hover:scale-105 cursor-pointer"
          />

          <div class="flex min-w-0 flex-1 flex-col gap-1">
            <div
              class="flex flex-col sm:flex-row sm:items-center justify-between"
            >
              <span class="text-sm font-semibold">
                {{ firstLetterToUpperCase(value.user.name) }}
              </span>

              <span class="text-sm text-neutral-500 line-clamp-2 truncate">
                {{ formatDateLong(value.createdAt) }}
              </span>
            </div>

            <span class="break-words text-sm leading-relaxed text-muted">
              {{ value.message }}
            </span>
          </div>
        </div>
      </UCard>
    </UCard>

    <UButton
      icon="i-lucide-arrow-down"
      color="neutral"
      variant="outline"
      size="sm"
      class="absolute bottom-3 right-3 rounded-full"
      :disabled="!taskActivity.length"
      @click="scrollToBottom"
    />
  </div>
</template>

<script setup lang="ts">
import { nextTick, onMounted, ref } from "vue";
import type { TaskActivityModel } from "~/stores/task/types";
// :style="{ visibility: isReady ? 'visible' : 'hidden' }"
defineProps<{
  taskActivity: TaskActivityModel[];
}>();

const activityCard = useTemplateRef("activityCard");
// const isReady = ref(false);

let animationFrame: number | null = null;

function scrollToBottom() {
  const element = activityCard.value?.$el;

  if (!element) return;

  if (animationFrame !== null) {
    cancelAnimationFrame(animationFrame);
  }

  const startPosition = element.scrollTop;
  const distance = element.scrollHeight - element.clientHeight - startPosition;

  if (distance <= 0) return;

  const duration = 600;
  const startTime = performance.now();

  function animate(currentTime: number) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const easedProgress = 1 - Math.pow(1 - progress, 3);

    element.scrollTop = startPosition + distance * easedProgress;

    if (progress < 1) {
      animationFrame = requestAnimationFrame(animate);
    } else {
      animationFrame = null;
    }
  }

  animationFrame = requestAnimationFrame(animate);
}

onMounted(async () => {
  // await nextTick();

  const element = activityCard.value?.$el;

  if (element) {
    element.scrollTop = element.scrollHeight;
  }

  // isReady.value = true;
});

onUpdated(() => {
  scrollToBottom();
});
</script>

<style scoped>
.activity-scroll {
  scrollbar-width: none;
}

.activity-scroll::-webkit-scrollbar {
  display: none;
}
</style>
