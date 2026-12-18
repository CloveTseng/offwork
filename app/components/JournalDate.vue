<script setup lang="ts">
const selected = defineModel<Date>({ required: true });
const props = defineProps<{ today: Date }>();
const open = ref(false);
const current = computed(() => isSameDay(selected.value, props.today));
</script>
<template>
  <LayoutDateNavigation
    :date-text="
      (current ? '今天 ・ ' : '') + toDateParam(selected).replaceAll('-', '/')
    "
    :can-go-next="!current"
    @prev="selected = addDays(selected, -1)"
    @next="selected = addDays(selected, 1)"
    @open-modal="open = true"
  />
  <button
    v-if="!current"
    class="mx-auto block px-4 py-1 text-sm text-primary"
    @click="selected = today"
  >
    回到今天
  </button>
  <CommonModal v-model:show="open" label="選擇日期"
    ><CommonCalendar
      :selected="selected"
      :max="today"
      @select-day="
        (date: Date) => {
          selected = date;
          open = false;
        }
      "
  /></CommonModal>
</template>
