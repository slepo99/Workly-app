<template>
  <div class="overflow-hidden rounded-lg border border-default">
    <div class="flex flex-col gap-3 bg-elevated p-3 sm:gap-4 sm:p-4">
      <div class="flex items-center justify-between gap-3">
        <div class="flex min-w-0 items-center gap-3 sm:gap-4">
          <USkeleton
            class="h-12 w-16 shrink-0 rounded-xl bg-accented sm:h-14 sm:w-20"
          />

          <div class="flex min-w-0 flex-col gap-2">
            <USkeleton class="h-5 w-36 bg-accented sm:w-44" />
            <USkeleton class="h-3 w-16 bg-accented" />
          </div>
        </div>

        <div class="flex shrink-0 items-center gap-3 sm:gap-4">
          <USkeleton class="hidden h-2 w-40 bg-accented sm:block" />
          <USkeleton class="size-8 rounded-md bg-accented" />
        </div>
      </div>

      <USkeleton class="h-1.5 w-full bg-accented sm:hidden" />
    </div>
  </div>
</template>
