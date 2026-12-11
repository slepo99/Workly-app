<template>
  <div class="flex min-h-screen flex-col">
    <LayoutAppLoginHeader />
    <UMain class="flex-1">
      <UContainer class="py-6">
        <slot />
      </UContainer>
    </UMain>
    <LayoutAppFooter />
  </div>
</template>
