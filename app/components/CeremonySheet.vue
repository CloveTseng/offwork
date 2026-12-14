<script setup lang="ts">
const showCeremonyNav = defineModel<boolean>({ required: true });
</script>

<template>
  <!-- 下班了，也讓腦袋收工吧！ -->
  <LayoutBottomSheet
    v-model="showCeremonyNav"
    hasBottomBar
    :threshold="0.3"
    :backdrop-fade="0.6"
  >
    <div class="mb-6 text-center">
      <h3 class="mb-2 text-xl font-bold text-white">
        下班了，也讓腦袋收工吧！
      </h3>
      <p class="text-md text-neutral-300">你現在的狀態如何呢？</p>
    </div>
    <ul class="space-y-4">
      <li>
        <NuxtLink to="/yelling" class="gradient-card-border rounded-[32px]">
          <article
            class="flex items-center gap-5 rounded-[32px] bg-neutral p-5"
          >
            <img
              src="/images/home/eruption.webp"
              width="360"
              height="300"
              alt="感覺有點煩"
              class="w-[120px]"
            />
            <div>
              <h4 class="mb-1 text-md font-bold text-white">感覺有點煩</h4>
              <p class="flex items-center gap-0.5 text-md text-neutral-300">
                讓我吼一吼
                <img
                  src="/icons/right-arrow.svg"
                  width="24"
                  height="24"
                  alt="右箭頭"
                />
              </p>
            </div>
          </article>
        </NuxtLink>
      </li>
      <li>
        <NuxtLink to="/find-peace" class="gradient-card-border rounded-[32px]">
          <article
            class="flex items-center gap-5 rounded-[32px] bg-neutral p-5"
          >
            <img
              src="/images/home/breath.webp"
              width="360"
              height="300"
              alt="想找回平靜"
              class="w-[120px]"
            />
            <div>
              <h4 class="mb-1 text-md font-bold text-white">想找回平靜</h4>
              <p class="flex items-center gap-0.5 text-md text-neutral-300">
                來吸幾口氣
                <img
                  src="/icons/right-arrow.svg"
                  width="24"
                  height="24"
                  alt="右箭頭"
                />
              </p>
            </div>
          </article>
        </NuxtLink>
      </li>
      <li>
        <NuxtLink
          to="/meditation"
          class="block rounded-full bg-neutral py-3 text-center font-bold text-primary"
          >靜一靜，開始冥想</NuxtLink
        >
      </li>
      <li>
        <button
          type="button"
          class="w-full rounded-full bg-neutral-900 px-6 py-3 text-center text-md font-bold text-neutral-100"
          @click="showCeremonyNav = false"
        >
          先躺平，晚點再說
        </button>
      </li>
    </ul>
    <LayoutBottomBar class="mb-2 mt-[27px]" />
  </LayoutBottomSheet>
</template>
