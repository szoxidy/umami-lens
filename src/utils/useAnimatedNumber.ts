import { onBeforeUnmount, ref, watch, type Ref } from 'vue'

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function useAnimatedNumber(source: () => number, duration = 360): Ref<number> {
  const current = ref(source())
  let frame = 0

  const stop = () => {
    if (frame) {
      cancelAnimationFrame(frame)
      frame = 0
    }
  }

  watch(source, (next) => {
    stop()
    const target = Number.isFinite(next) ? next : 0
    const startValue = Number.isFinite(current.value) ? current.value : 0
    if (prefersReducedMotion() || Math.abs(target - startValue) < 0.001) {
      current.value = target
      return
    }
    const startTime = performance.now()
    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration)
      const eased = 1 - (1 - progress) ** 3
      current.value = startValue + (target - startValue) * eased
      if (progress < 1) {
        frame = requestAnimationFrame(tick)
      } else {
        current.value = target
        frame = 0
      }
    }
    frame = requestAnimationFrame(tick)
  })

  onBeforeUnmount(stop)
  return current
}
