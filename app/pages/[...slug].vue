<script setup lang="ts">
definePageMeta({
  public: true,
});

throw createError({
  statusCode: 404,
  statusMessage: "Page not found",
  fatal: true,
});
</script>

<template>
  <div />
</template>