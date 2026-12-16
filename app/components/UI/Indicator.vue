<template>
  <UTooltip
    :text="tooltip ? tooltip : ''"
    :delay-duration="0"
    class="cursor-pointer"
  >
    <span
      class="h-3 w-3 rounded-full"
      :class="indicator ? 'bg-green-300' : 'bg-red-500'"
    ></span>
  </UTooltip>
</template>

<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    indicator: boolean;
    tooltip: string;
  }>(),
  {
    indicator: true,
  },
);
</script>

<style scoped></style>
