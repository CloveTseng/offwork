<script setup lang="ts">
definePageMeta({ header: { title: "設定", backTo: "/my" } });
useSeoMeta({
  title: "設定 | 健康生活 OFFWORK APP",
  ogTitle: "設定 | 健康生活 OFFWORK APP",
});

// 設定存在瀏覽器裡，掛載後才讀得到
const breathing = ref("");
const sleep = ref("");
const reminders = ref("");
onMounted(() => {
  breathing.value = `${readBreathingTargetMinutes()} 分鐘`;
  const { hours, minutes } = readSleepTarget();
  sleep.value = durationText(hours * 60 + minutes);
  const count = readReminders().filter((r) => r.isNotify).length;
  reminders.value = count ? `已開啟 ${count} 個` : "未開啟";
});

const groups = computed(() => [
  {
    title: "目標",
    links: [
      { to: "/my/target/breath", name: "呼吸時長", value: breathing.value },
      { to: "/my/target/sleep", name: "睡眠時長", value: sleep.value },
    ],
  },
  {
    title: "提醒與資料",
    links: [
      { to: "/my/notify", name: "通知", value: reminders.value },
      { to: "/my/data", name: "資料備份" },
    ],
  },
  {
    title: "關於",
    links: [
      { to: "/support", name: "使用說明與支援" },
      { to: "/privacy", name: "隱私權政策" },
      { to: "/licenses", name: "開放原始碼授權" },
    ],
  },
]);
</script>
<template>
  <main class="space-y-5 px-4 py-5 text-white">
    <section v-for="group in groups" :key="group.title">
      <h2 class="mb-2 px-2 text-sm text-neutral-300">{{ group.title }}</h2>
      <ul class="rounded-3xl bg-neutral-900 px-5">
        <li
          v-for="link in group.links"
          :key="link.to"
          class="border-neutral not-first:border-t"
        >
          <NuxtLink :to="link.to" class="flex items-center gap-2 py-4">
            <span class="font-bold">{{ link.name }}</span>
            <span v-if="link.value" class="ml-auto text-sm text-neutral-300">{{
              link.value
            }}</span>
            <img
              src="/icons/my/arrowRight.svg"
              width="17"
              height="17"
              alt=""
              :class="{ 'ml-auto': !link.value }"
            />
          </NuxtLink>
        </li>
      </ul>
    </section>
  </main>
</template>
