<script setup lang="ts">
defineProps<{ title: string; description?: string }>()
defineEmits<{ close: [] }>()
</script>

<template>
  <div class="modal-backdrop" role="presentation" @click.self="$emit('close')">
    <section class="modal-dialog" role="dialog" aria-modal="true" :aria-label="title">
      <header class="modal-dialog__header"><div><h2>{{ title }}</h2><p v-if="description">{{ description }}</p></div><button class="icon-button" type="button" aria-label="关闭" @click="$emit('close')">×</button></header>
      <div class="modal-dialog__body"><slot /></div>
    </section>
  </div>
</template>
