<template>
  <div
    class="flex items-center gap-3 bg-elevated p-3 sm:gap-4 sm:p-4 rounded-lg"
  >
    <USkeleton class="size-3 shrink-0 rounded-full bg-accented" />

    <div
      class="grid w-full grid-cols-[40%_20%_40%] max-sm:flex max-sm:flex-col max-sm:gap-3"
    >
      <div class="flex flex-col gap-2">
        <USkeleton class="h-5 w-40 bg-accented sm:h-6 sm:w-52" />

        <div class="flex items-center gap-1">
          <USkeleton class="size-4 shrink-0 rounded bg-accented" />
          <USkeleton class="h-4 w-28 bg-accented" />
        </div>

        <div class="flex items-center gap-1">
          <USkeleton class="size-4 shrink-0 rounded bg-accented" />
          <USkeleton class="h-4 w-44 max-w-full bg-accented" />
        </div>
      </div>

      <div class="flex items-center">
        <USkeleton class="h-6 w-20 rounded-full bg-accented" />
      </div>

      <div class="flex items-center justify-between gap-4 sm:gap-16">
        <div class="flex items-center -space-x-2">
          <USkeleton class="size-8 rounded-full bg-accented" />
          <USkeleton class="size-8 rounded-full bg-accented" />
          <USkeleton class="size-8 rounded-full bg-accented" />
        </div>

        <div class="flex items-center gap-1">
          <USkeleton class="size-8 rounded-full bg-accented" />
          <USkeleton class="size-8 rounded-full bg-accented" />
          <USkeleton class="size-8 rounded-full bg-accented" />
        </div>
      </div>
    </div>
  </div>
</template>
