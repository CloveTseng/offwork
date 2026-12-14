<template>
  <nav
    class="mb-4 grid grid-cols-2 rounded-full bg-neutral-900 p-1 text-center font-bold text-neutral-300"
    aria-label="練習類型"
  >
    <NuxtLink
      v-for="tab in [
        { url: '/find-peace', name: '呼吸' },
        { url: '/meditation', name: '冥想' },
      ]"
      :key="tab.url"
      :to="tab.url"
      class="rounded-full py-1"
      exact-active-class="bg-neutral text-white shadow-tab"
      >{{ tab.name }}</NuxtLink
    >
  </nav>
</template>
