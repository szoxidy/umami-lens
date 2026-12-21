<script setup lang="ts">
import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-vue-next'
import { computed } from 'vue'
import { formatChange, formatDuration, formatNumber } from '../utils/format'
import { useAnimatedNumber } from '../utils/useAnimatedNumber'
import DimensionIcon from './DimensionIcon.vue'

const props = defineProps<{ label: string; value: number; previous?: number; duration?: boolean; percentage?: boolean; icon: 'visitors' | 'visits' | 'pageviews' | 'bounce' | 'duration' }>()
const change = computed(() => props.previous === undefined ? 0 : formatChange(props.value, props.previous))
const positive = computed(() => change.value >= 0)
const animatedValue = useAnimatedNumber(() => props.value, 380)
const animatedChange = useAnimatedNumber(() => Math.abs(change.value), 320)
const formatted = computed(() => props.duration
  ? formatDuration(Math.round(animatedValue.value))
  : props.percentage
    ? `${Math.round(animatedValue.value * 10) / 10}%`
    : formatNumber(Math.round(animatedValue.value)))
</script>

<template>
  <article class="metric-card">
    <div class="metric-card__top"><span>{{ label }}</span><span class="metric-card__badge"><DimensionIcon :value="icon" type="kpi" :size="18" /></span></div>
    <strong class="metric-card__value">{{ formatted }}</strong>
    <div class="metric-card__change" :class="{ 'metric-card__change--positive': positive, 'metric-card__change--negative': !positive }">
      <ArrowUpRight v-if="change > 0" :size="14" />
      <ArrowDownRight v-else-if="change < 0" :size="14" />
      <Minus v-else :size="14" />
      <span>{{ Math.round(animatedChange * 10) / 10 }}%</span><small>较上期</small>
    </div>
  </article>
</template>
