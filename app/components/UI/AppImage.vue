<template>
  <img
    v-if="src"
    :src="src"
    :alt="alt"
    :class="[
      imageSize,
      shapeClasses[shape],
      'shrink-0 object-cover',
    ]"
  />

  <div
    v-else
    :class="[
      placeholderSize,
      shapeClasses[shape],
      'flex shrink-0 items-center justify-center border border-dashed border-neutral-300 text-muted dark:border-neutral-600',
    ]"
  >
    <UIcon :name="fallbackIcon" :class="iconSize" />
  </div>
</template>

<script setup lang="ts">

//todo: use this component
withDefaults(
  defineProps<{
    src?: string | null;
    alt?: string;
    imageSize?: string;
    placeholderSize?: string;
    iconSize?: string;
    fallbackIcon?: string;
    shape?: "circle" | "rounded" | "square";
  }>(),
  {
    alt: "",
    imageSize: "h-12 w-12 sm:h-18 sm:w-18",
    placeholderSize: "h-12 w-12 sm:h-22 sm:w-22",
    iconSize: "h-6 w-6",
    fallbackIcon: "i-lucide-image",
    shape: "circle",
  },
);

const shapeClasses = {
  circle: "rounded-full",
  rounded: "rounded-xl",
  square: "rounded-none",
};
</script>