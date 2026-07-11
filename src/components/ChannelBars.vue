<script setup lang="ts">
import { computed, ref } from 'vue'
import { channelTotals, channelInitials } from '../data/orders'
import { t, fmtN } from '../i18n'

const max = computed(() => Math.max(...channelTotals.map((c) => c.orders)))
const total = computed(() => channelTotals.reduce((s, c) => s + c.orders, 0))
const hover = ref<string | null>(null)

function pct(orders: number) {
  return fmtN((orders / total.value) * 100, { maximumFractionDigits: 1 })
}
</script>

<template>
  <div class="card channels">
    <div class="head">
      <h3>{{ t('channels.title') }}</h3>
      <p class="sub">{{ t('common.last30') }} · {{ fmtN(total) }} {{ t('unit.orders') }}</p>
    </div>

    <div
      v-for="c in channelTotals"
      :key="c.channel"
      class="row"
      :class="{ dim: hover !== null && hover !== c.channel }"
      @mouseenter="hover = c.channel"
      @mouseleave="hover = null"
    >
      <span class="chip" aria-hidden="true">{{ channelInitials[c.channel] }}</span>
      <span class="name">{{ c.channel }}</span>
      <div class="track">
        <div class="bar" :style="{ width: (c.orders / max) * 100 + '%' }"></div>
      </div>
      <span class="val">{{ fmtN(c.orders) }}</span>
      <span class="pct">{{ pct(c.orders) }}%</span>
    </div>
  </div>
</template>

<style scoped>
.channels {
  padding: 18px 20px;
}

.head {
  margin-bottom: 14px;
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

.row {
  display: grid;
  grid-template-columns: 24px 112px 1fr 44px 44px;
  align-items: center;
  gap: 10px;
  padding: 6px 0;
  transition: opacity 0.15s;
}

.row.dim {
  opacity: 0.45;
}

.chip {
  width: 24px;
  height: 24px;
  border-radius: 6px;
  background: var(--soft);
  color: var(--ink);
  font-size: 10px;
  font-weight: 700;
  display: grid;
  place-items: center;
}

.name {
  font-size: 12px;
  font-weight: 500;
  color: var(--ink-2);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.track {
  height: 14px;
}

.bar {
  height: 100%;
  background: var(--chart);
  border-radius: 0 4px 4px 0;
  min-width: 3px;
}

.val {
  font-size: 12px;
  font-weight: 600;
  color: var(--ink);
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.pct {
  font-size: 11px;
  color: var(--ink-3);
  text-align: right;
  font-variant-numeric: tabular-nums;
}
</style>
