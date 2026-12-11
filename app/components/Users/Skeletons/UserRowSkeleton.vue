<template>
  <div class="w-full overflow-x-auto">
    <table class="w-full min-w-[900px] table-fixed">
      <colgroup>
        <col class="w-[7%]" />
        <col class="w-[14%]" />
        <col class="w-[18%]" />
        <col class="w-[13%]" />
        <col class="w-[10%]" />
        <col class="w-[13%]" />
        <col class="w-[15%]" />
        <col class="w-[10%]" />
      </colgroup>

      <tbody>
        <tr class="border-b border-default">
          <td class="px-4 py-3">
            <USkeleton class="size-10 rounded-full" />
          </td>

          <td class="px-4 py-3">
            <USkeleton class="h-4 w-28" />
          </td>

          <td class="px-4 py-3">
            <USkeleton class="h-4 w-40 max-w-full" />
          </td>

          <td class="px-4 py-3">
            <USkeleton class="h-4 w-24" />
          </td>

          <td class="px-4 py-3">
            <USkeleton class="h-4 w-16" />
          </td>

          <td class="px-4 py-3">
            <USkeleton class="h-4 w-24" />
          </td>

          <td class="px-4 py-3">
            <USkeleton class="h-4 w-24 max-w-full" />
          </td>

          <td class="px-4 py-3">
            <div class="flex items-center gap-1">
              <USkeleton class="size-8 rounded-md" />
              <USkeleton class="size-8 rounded-md" />
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
