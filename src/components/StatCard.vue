<script setup lang="ts">
import { computed } from 'vue'
import { t, fmtN } from '../i18n'

const props = defineProps<{
  label: string
  value: string
  delta?: number
  deltaLabel?: string
  trend?: number[]
  /** Set when a rising number is bad (e.g. late orders). */
  upIsBad?: boolean
}>()

const deltaGood = computed(() =>
  props.delta === undefined ? true : props.upIsBad ? props.delta < 0 : props.delta >= 0,
)

const sparkline = computed(() => {
  const t = props.trend
  if (!t || t.length < 2) return null
  const w = 72
  const h = 26
  const min = Math.min(...t)
  const max = Math.max(...t)
  const span = max - min || 1
  const pts = t.map((v, i) => ({
    x: (i / (t.length - 1)) * (w - 4) + 2,
    y: h - 3 - ((v - min) / span) * (h - 6),
  }))
  return {
    w,
    h,
    path: pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '),
    last: pts[pts.length - 1],
  }
})
</script>

<template>
  <div class="card stat">
    <p class="label">{{ label }}</p>
    <div class="row">
      <p class="value">{{ value }}</p>
      <svg v-if="sparkline" :width="sparkline.w" :height="sparkline.h" aria-hidden="true">
        <path :d="sparkline.path" fill="none" stroke="var(--soft)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
        <circle :cx="sparkline.last.x" :cy="sparkline.last.y" r="3.5" fill="var(--chart)" stroke="var(--card)" stroke-width="2" />
      </svg>
    </div>
    <p v-if="delta !== undefined" class="delta" :class="deltaGood ? 'good' : 'bad'">
      <span aria-hidden="true">{{ delta >= 0 ? '▲' : '▼' }}</span>
      {{ fmtN(Math.abs(delta)) }}% {{ deltaLabel ?? t('common.vsYesterday') }}
    </p>
  </div>
</template>

<style scoped>
.stat {
  padding: 16px 18px;
}

.label {
  margin: 0 0 6px;
  font-size: 12px;
  font-weight: 500;
  color: var(--ink-2);
}

.row {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 8px;
}

.value {
  margin: 0;
  font-size: 24px;
  font-weight: 600;
  line-height: 1.1;
  color: var(--ink);
}

.delta {
  margin: 8px 0 0;
  font-size: 11px;
  font-weight: 600;
}

.delta span {
  font-size: 9px;
}

.delta.good {
  color: var(--status-good);
}

.delta.bad {
  color: var(--status-bad);
}
</style>
