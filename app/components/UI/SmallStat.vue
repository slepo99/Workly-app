<template>
  <UCard
    :ui="{
      body: 'py-1 sm:py-2 px-2 sm:px-3',
    }"
  >
    <div class="flex items-center gap-3">
      <div class="flex items-start justify-center shrink-0">
        <slot name="icon" />
      </div>

      <div class="flex min-w-0 flex-col items-start justify-center">
        <span class="w-full truncate text-sm text-neutral-500">
          <slot name="title" />
        </span>

        <span class="w-full truncate text-md font-semibold">
          <slot name="value" />
        </span>
      </div>
    </div>
  </UCard>
</template>
