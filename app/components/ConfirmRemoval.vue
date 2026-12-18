<script setup lang="ts">
const show = defineModel<boolean>({ required: true });
const { item = "紀錄" } = defineProps<{ item?: string }>();
defineEmits<{ confirm: [] }>();
</script>

<template>
  <ConfirmDialog
    v-model="show"
    :title="`刪除這筆${item}？`"
    confirm-label="確認刪除"
    is-danger
    @confirm="$emit('confirm')"
  >
    刪除後就找不回來了。
  </ConfirmDialog>
</template>
