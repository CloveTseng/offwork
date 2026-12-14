<script setup lang="ts">
const email = useRuntimeConfig().public.supportEmail;
</script>
<template>
  <section v-if="email" class="rounded-3xl bg-neutral-900 p-5">
    <h2 class="mb-2 text-lg font-bold text-white">聯絡我們</h2>
    <a class="break-all text-primary underline" :href="'mailto:' + email">{{
      email
    }}</a>
    <p class="mt-2">
      請附上裝置型號、系統版本和發生問題的步驟。請勿寄送私人筆記或錄音。
    </p>
  </section>
</template>
