<script setup lang="ts" generic="Key extends string">
defineProps<{ views: { key: Key; label: string }[] }>();
const active = defineModel<Key>({ required: true });
</script>

<template>
  <div
    role="group"
    aria-label="統計範圍"
    class="mx-4 grid grid-cols-4 rounded-full bg-neutral-900 p-1"
  >
    <button
      v-for="view in views"
      :key="view.key"
      type="button"
      class="rounded-full py-1 text-center font-bold transition duration-300 ease-in-out"
      :class="
        view.key === active ? 'bg-neutral text-white' : 'text-neutral-300'
      "
      :aria-pressed="view.key === active"
      @click="active = view.key"
    >
      {{ view.label }}
    </button>
  </div>
</template>
