<script setup lang="ts">
defineProps<{ score: number }>();
const colors = ["#7fc9e1", "#ff937d", "#bab9c0", "#c1e076", "#ffd581"];
const mouths = [
  "M14 29 Q20 21 26 29",
  "M14 27 L26 25",
  "M15 26 H25",
  "M14 24 Q20 30 26 24",
  "M12 23 Q20 35 28 23 Z",
];
</script>
<template>
  <svg viewBox="0 0 40 40" fill="none" aria-hidden="true">
    <circle cx="20" cy="20" r="19" :fill="colors[score - 1]" />
    <g stroke="#29292D" stroke-width="2.4" stroke-linecap="round">
      <path
        v-if="score === 4 || score === 5"
        d="M10 18 Q13 13 16 18 M24 18 Q27 13 30 18"
      />
      <path v-else d="M13 16v2 M27 16v2" />
      <path v-if="score === 2" d="M10 11l6 2 M30 11l-6 2" />
      <path :d="mouths[score - 1]" :fill="score === 5 ? '#29292D' : 'none'" />
    </g>
  </svg>
</template>
