<script setup>
defineProps({
  /** 火山君說的話 */
  message: {
    type: String,
    default: "還好嗎？你似乎壓力很大，吼一吼有沒有比較舒服啊～",
  },
});
</script>
<template>
  <section>
    <div class="grid grid-cols-4 gap-2 pb-4">
      <div class="size-20 rounded-full">
        <div class="h-full w-full overflow-hidden rounded-full bg-secondary">
          <img
            src="/images/home/normal-circle.webp"
            width="240"
            height="240"
            alt="綠色火山君"
            class="scale-100 object-top"
            loading="lazy"
          />
        </div>
      </div>
      <div class="col-span-3 rounded-3xl bg-primary">
        <p
          class="relative px-5 py-4 text-[#27292B] before:absolute before:top-1/3 before:-left-3.75 before:z-10 before:h-3.75 before:w-5 before:-translate-y-1/2 before:bg-[url(/images/home/triangle.svg)] before:bg-contain before:bg-center before:bg-no-repeat before:content-['']"
        >
          <span class="font-medium">{{ message }}</span>
        </p>
      </div>
    </div>
  </section>
</template>
<style scoped></style>
