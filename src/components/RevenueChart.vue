<script setup lang="ts">
import { computed, ref } from 'vue'
import { dailyRevenue } from '../data/laporan'
import { formatRupiah, formatCompactRupiah } from '../data/orders'
import { t, fmtN, locale } from '../i18n'

const ranges = [
  { label: 'range.7d', days: 7 },
  { label: 'range.14d', days: 14 },
  { label: 'range.30d', days: 30 },
]
const range = ref(30)

const W = 760
const H = 240
const PAD = { top: 16, right: 76, bottom: 28, left: 48 }

const data = computed(() => dailyRevenue.slice(-range.value))

const JT = 1_000_000

const yStep = computed(() => {
  const maxJt = Math.max(...data.value.map((d) => d.value)) / JT
  const steps = [1, 2, 5, 10, 20, 25, 50]
  return (steps.find((s) => maxJt / s <= 5) ?? 50) * JT
})

const yMax = computed(() => {
  const max = Math.max(...data.value.map((d) => d.value))
  return Math.ceil(max / yStep.value) * yStep.value
})

const yTicks = computed(() => {
  const ticks = []
  for (let v = 0; v <= yMax.value; v += yStep.value) ticks.push(v)
  return ticks
})

const points = computed(() => {
  const d = data.value
  const innerW = W - PAD.left - PAD.right
  const innerH = H - PAD.top - PAD.bottom
  return d.map((pt, i) => ({
    ...pt,
    x: PAD.left + (i / (d.length - 1)) * innerW,
    y: PAD.top + innerH - (pt.value / yMax.value) * innerH,
  }))
})

const linePath = computed(() =>
  points.value.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '),
)

const areaPath = computed(() => {
  const pts = points.value
  const baseline = H - PAD.bottom
  return `${linePath.value} L${pts[pts.length - 1].x.toFixed(1)},${baseline} L${pts[0].x.toFixed(1)},${baseline} Z`
})

const xLabels = computed(() => {
  const pts = points.value
  const every = Math.ceil(pts.length / 7)
  return pts.filter((_, i) => i % every === 0 || i === pts.length - 1)
})

function yFor(v: number) {
  const innerH = H - PAD.top - PAD.bottom
  return PAD.top + innerH - (v / yMax.value) * innerH
}

const hover = ref<number | null>(null)

function onMove(e: MouseEvent) {
  const svg = e.currentTarget as SVGSVGElement
  const rect = svg.getBoundingClientRect()
  const x = ((e.clientX - rect.left) / rect.width) * W
  const pts = points.value
  let best = 0
  for (let i = 1; i < pts.length; i++) {
    if (Math.abs(pts[i].x - x) < Math.abs(pts[best].x - x)) best = i
  }
  hover.value = best
}

const hovered = computed(() => (hover.value === null ? null : points.value[hover.value]))

const tooltipStyle = computed(() => {
  if (!hovered.value) return {}
  const flip = hovered.value.x > W - 170
  return {
    left: `${((hovered.value.x + (flip ? -12 : 12)) / W) * 100}%`,
    top: `${(hovered.value.y / H) * 100}%`,
    transform: flip ? 'translate(-100%, -50%)' : 'translateY(-50%)',
  }
})

const endPoint = computed(() => points.value[points.value.length - 1])

function axisLabel(tick: number) {
  if (tick === 0) return '0'
  return `${fmtN(tick / JT)}${locale.value === 'id' ? ' jt' : 'M'}`
}
</script>

<template>
  <div class="card chart-card">
    <div class="head">
      <div>
        <h3>{{ t('chart.revenueTitle') }}</h3>
        <p class="sub">{{ t('chart.revenueSub') }}</p>
      </div>
      <div class="range" role="group">
        <button
          v-for="r in ranges"
          :key="r.days"
          :class="{ on: range === r.days }"
          @click="range = r.days"
        >
          {{ t(r.label) }}
        </button>
      </div>
    </div>

    <div class="plot">
      <svg
        :viewBox="`0 0 ${W} ${H}`"
        preserveAspectRatio="none"
        @mousemove="onMove"
        @mouseleave="hover = null"
      >
        <g v-for="tick in yTicks" :key="tick">
          <line :x1="PAD.left" :x2="W - PAD.right" :y1="yFor(tick)" :y2="yFor(tick)" stroke="var(--line)" stroke-width="1" />
          <text :x="PAD.left - 8" :y="yFor(tick) + 4" text-anchor="end" class="tick">
            {{ axisLabel(tick) }}
          </text>
        </g>

        <text
          v-for="p in xLabels"
          :key="p.label"
          :x="p.x"
          :y="H - 8"
          text-anchor="middle"
          class="tick"
        >
          {{ p.label }}
        </text>

        <path :d="areaPath" fill="var(--chart)" opacity="0.1" />
        <path :d="linePath" fill="none" stroke="var(--chart)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />

        <g v-if="hovered">
          <line :x1="hovered.x" :x2="hovered.x" :y1="PAD.top" :y2="H - PAD.bottom" stroke="var(--ink-3)" stroke-width="1" />
          <circle :cx="hovered.x" :cy="hovered.y" r="5" fill="var(--chart)" stroke="var(--card)" stroke-width="2" />
        </g>

        <g v-if="!hovered">
          <circle :cx="endPoint.x" :cy="endPoint.y" r="4" fill="var(--chart)" stroke="var(--card)" stroke-width="2" />
          <text :x="endPoint.x + 8" :y="endPoint.y + 4" class="end-label">
            {{ formatCompactRupiah(endPoint.value) }}
          </text>
        </g>
      </svg>

      <div v-if="hovered" class="tooltip" :style="tooltipStyle">
        <p class="t-date">{{ hovered.label }} 2026</p>
        <p class="t-val"><span class="key" aria-hidden="true"></span>{{ formatRupiah(hovered.value) }}</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.chart-card {
  padding: 18px 20px 12px;
}

.head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
}

h3 {
  font-size: 15px;
  font-weight: 600;
}

.sub {
  margin: 2px 0 0;
  font-size: 12px;
  color: var(--ink-3);
}

.range {
  display: flex;
  gap: 4px;
  background: var(--bg);
  border-radius: 8px;
  padding: 3px;
}

.range button {
  border: none;
  background: transparent;
  font-size: 12px;
  font-weight: 500;
  color: var(--ink-2);
  padding: 5px 10px;
  border-radius: 6px;
}

.range button.on {
  background: var(--card);
  color: var(--ink);
  font-weight: 600;
  box-shadow: 0 1px 2px rgba(48, 56, 65, 0.12);
}

.plot {
  position: relative;
}

svg {
  display: block;
  width: 100%;
  height: auto;
}

.tick {
  font-family: var(--font);
  font-size: 10px;
  fill: var(--ink-3);
  font-variant-numeric: tabular-nums;
}

.end-label {
  font-family: var(--font);
  font-size: 11px;
  font-weight: 600;
  fill: var(--ink);
}

.tooltip {
  position: absolute;
  pointer-events: none;
  background: var(--ink);
  color: #fff;
  border-radius: 8px;
  padding: 8px 10px;
  min-width: 130px;
  box-shadow: 0 4px 12px rgba(48, 56, 65, 0.25);
}

.tooltip p {
  margin: 0;
}

.t-date {
  font-size: 10px;
  color: #aeb6bd;
  margin-bottom: 2px;
}

.t-val {
  font-size: 12px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 6px;
}

.key {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--chart);
  display: inline-block;
}
</style>
