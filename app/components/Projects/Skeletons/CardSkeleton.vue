<template>
  <UCard
    class="card-shadow"
    :ui="{
      header: 'p-0',
      body: 'lg:p-4',
    }"
  >
    <template #header>
      <USkeleton class="aspect-[16/7] w-full rounded-t-xl my-2" />
    </template>

    <div>
      <div class="flex items-center justify-between gap-2">
        <USkeleton class="h-6 w-2/3" />
        <USkeleton class="h-5 w-16 rounded-full" />
      </div>

      <div class="mt-3 space-y-2">
        <USkeleton class="h-4 w-full" />
        <USkeleton class="h-4 w-4/5" />
      </div>

      <div class="mt-3 flex items-center justify-between">
        <USkeleton class="h-4 w-10" />
        <USkeleton class="h-6 w-12" />
      </div>

      <USkeleton class="mt-4 h-2 w-full rounded-full" />
    </div>
  </UCard>
</template>
