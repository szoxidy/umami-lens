<script setup lang="ts">
import { computed } from 'vue'
import { formatDuration, formatNumber } from '../utils/format'
import { useAnimatedNumber } from '../utils/useAnimatedNumber'

const props = defineProps<{ value: number; mode?: 'number' | 'percent' | 'duration'; decimals?: number }>()
const animated = useAnimatedNumber(() => props.value, 360)
const text = computed(() => {
  if (props.mode === 'duration') return formatDuration(Math.round(animated.value))
  if (props.mode === 'percent') {
    const factor = 10 ** (props.decimals ?? 0)
    return `${Math.round(animated.value * factor) / factor}%`
  }
  return formatNumber(Math.round(animated.value))
})
</script>

<template>{{ text }}</template>
