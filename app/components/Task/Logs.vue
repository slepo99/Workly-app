<template>
  <div v-for="value in taskActivity">
    {{ value.message }}
  </div>
</template>

<script setup lang="ts">
import type { TaskActivityModel } from "~/stores/task/types";

const props = defineProps<{
  taskActivity: TaskActivityModel[];
}>();
</script>

<style scoped></style>
