<script setup lang="ts">
withDefaults(defineProps<{ size?: number }>(), { size: 28 })
</script>

<template>
  <svg class="brand-logo" :width="size" :height="size" viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <rect x="1" y="1" width="30" height="30" rx="8.5" class="brand-logo__bg" />
    <circle cx="15" cy="15" r="7.2" stroke="currentColor" stroke-opacity=".28" stroke-width="1.6" />
    <path d="M10.8 18.2V15.4M15 18.2V12.2M19.2 18.2V14.2" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" />
    <path d="M20.3 20.3L23.8 23.8" stroke="currentColor" stroke-opacity=".72" stroke-width="2" stroke-linecap="round" />
    <circle cx="15" cy="12.2" r="1.15" class="brand-logo__dot" />
  </svg>
</template>
