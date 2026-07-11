<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  deliveryOrders,
  lineTotals,
  unitsReceived,
  unitsRejected,
  qcPassRate,
  type DeliveryOrder,
  type DOStatus,
} from '../data/penerimaan'
import StatCard from './StatCard.vue'
import DODrawer from './DODrawer.vue'
import QCScanStation from './QCScanStation.vue'
import { t, fmtN } from '../i18n'

const statuses: Array<'Semua' | DOStatus> = ['Semua', 'Menunggu QC', 'QC Berjalan', 'Selesai']

const statusClass: Record<DOStatus, string> = {
  'Menunggu QC': 'info',
  'QC Berjalan': 'warn',
  Selesai: 'good',
}

const activeStatus = ref<'Semua' | DOStatus>('Semua')
const query = ref('')
const detail = ref<DeliveryOrder | null>(null)
const scanning = ref<DeliveryOrder | null>(null)
const toast = ref('')
let toastTimer: ReturnType<typeof setTimeout> | undefined

const filtered = computed(() =>
  deliveryOrders.filter((d) => {
    if (activeStatus.value !== 'Semua' && d.status !== activeStatus.value) return false
    const q = query.value.trim().toLowerCase()
    if (!q) return true
    return (
      d.id.toLowerCase().includes(q) ||
      d.doNumber.toLowerCase().includes(q) ||
      d.container.toLowerCase().includes(q) ||
      d.lines.some((l) => l.product.toLowerCase().includes(q) || l.sku.toLowerCase().includes(q))
    )
  }),
)

function count(s: 'Semua' | DOStatus) {
  return s === 'Semua' ? deliveryOrders.length : deliveryOrders.filter((d) => d.status === s).length
}

function progress(d: DeliveryOrder) {
  const t = lineTotals(d)
  return { ...t, pct: t.expected === 0 ? 0 : (t.scanned / t.expected) * 100 }
}

function showToast(message: string) {
  toast.value = message
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (toast.value = ''), 2600)
}

function onDrawerAction(message: string) {
  detail.value = null
  showToast(message)
}

function openScanStation() {
  scanning.value = detail.value
  detail.value = null
}
</script>

<template>
  <div class="page">
    <QCScanStation v-if="scanning" :order="scanning" @back="scanning = null" />

    <template v-else>
    <section class="stats">
      <StatCard :label="t('rcv.doMonth')" :value="String(deliveryOrders.length)" />
      <StatCard :label="t('rcv.units')" :value="fmtN(unitsReceived)" />
      <StatCard
        :label="t('rcv.passRate')"
        :value="fmtN(qcPassRate, { maximumFractionDigits: 1 }) + '%'"
      />
      <StatCard :label="t('rcv.rejected')" :value="String(unitsRejected)" />
    </section>

    <div class="card toolbar">
      <input v-model="query" type="search" :placeholder="t('rcv.search')" />
      <select>
        <option>{{ t('common.thisMonth') }}</option>
        <option>{{ t('common.last30') }}</option>
        <option>{{ t('common.lastMonth') }}</option>
      </select>
      <div class="spacer"></div>
      <button class="ghost" @click="showToast(t('rcv.toastExport'))">{{ t('common.export') }}</button>
      <button class="cta" @click="showToast(t('rcv.toastOcr'))">{{ t('rcv.newDo') }}</button>
    </div>

    <div class="card table-card">
      <div class="tabs" role="tablist">
        <button
          v-for="s in statuses"
          :key="s"
          role="tab"
          :aria-selected="activeStatus === s"
          :class="{ on: activeStatus === s }"
          @click="activeStatus = s"
        >
          {{ s === 'Semua' ? t('common.all') : t('dostatus.' + s) }} <span class="count">{{ count(s) }}</span>
        </button>
      </div>

      <div class="scroll">
        <table>
          <thead>
            <tr>
              <th>{{ t('rcv.thNo') }}</th>
              <th>{{ t('rcv.thContainer') }}</th>
              <th>{{ t('rcv.thInput') }}</th>
              <th>{{ t('rcv.thProgress') }}</th>
              <th class="num">{{ t('rcv.thExpected') }}</th>
              <th class="num">{{ t('rcv.thPassed') }}</th>
              <th class="num">{{ t('rcv.thRejected') }}</th>
              <th>{{ t('th.status') }}</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="d in filtered" :key="d.id" @click="detail = d">
              <td>
                <p class="id">{{ d.id }}</p>
                <p class="sub-line">{{ d.doNumber }}</p>
                <p class="sub-line">{{ d.arrival }}</p>
              </td>
              <td class="container">{{ d.container }}</td>
              <td>
                <span class="pill" :class="d.capture === 'OCR' ? 'neutral' : 'muted-pill'">
                  {{ d.capture }}
                </span>
              </td>
              <td class="progress-cell">
                <div class="track">
                  <div class="bar" :style="{ width: progress(d).pct + '%' }"></div>
                </div>
                <p class="sub-line">
                  {{ t('rcv.scannedOf', { a: progress(d).scanned, b: progress(d).expected }) }}
                </p>
              </td>
              <td class="num">{{ progress(d).expected }}</td>
              <td class="num ok">{{ progress(d).passed }}</td>
              <td class="num" :class="progress(d).rejected > 0 ? 'bad' : 'muted'">
                {{ progress(d).rejected }}
              </td>
              <td>
                <span class="pill" :class="statusClass[d.status]">{{ t('dostatus.' + d.status) }}</span>
              </td>
              <td class="chevron" aria-hidden="true">›</td>
            </tr>
            <tr v-if="filtered.length === 0">
              <td colspan="9" class="empty">{{ t('common.noMatch') }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    </template>

    <DODrawer :order="detail" @close="detail = null" @action="onDrawerAction" @scan="openScanStation" />

    <Transition name="toast">
      <div v-if="toast" class="toast" role="status">{{ toast }}</div>
    </Transition>
  </div>
</template>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.stats {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
}

@media (max-width: 900px) {
  .stats {
    grid-template-columns: repeat(2, 1fr);
  }
}

.toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  flex-wrap: wrap;
}

.toolbar input {
  font-family: var(--font);
  font-size: 12px;
  color: var(--ink);
  border: 1px solid var(--line);
  border-radius: 8px;
  padding: 9px 12px;
  width: 280px;
  background: var(--card);
}

.toolbar input:focus {
  outline: 2px solid var(--soft);
  border-color: var(--chart);
}

.toolbar select {
  font-family: var(--font);
  font-size: 12px;
  color: var(--ink);
  border: 1px solid var(--line);
  border-radius: 8px;
  padding: 9px 10px;
  background: var(--card);
}

.spacer {
  flex: 1;
}

.ghost {
  border: 1px solid var(--line);
  background: var(--card);
  color: var(--ink-2);
  font-size: 12px;
  font-weight: 600;
  border-radius: 8px;
  padding: 9px 14px;
}

.ghost:hover {
  background: var(--bg);
}

.cta {
  border: none;
  border-radius: 8px;
  background: var(--accent);
  color: var(--ink);
  font-size: 12px;
  font-weight: 700;
  padding: 9px 14px;
  transition: filter 0.15s;
}

.cta:hover {
  filter: brightness(0.95);
}

.table-card {
  padding: 6px 20px 14px;
}

.tabs {
  display: flex;
  gap: 2px;
  border-bottom: 1px solid var(--line);
  overflow-x: auto;
}

.tabs button {
  border: none;
  background: transparent;
  font-size: 12px;
  font-weight: 500;
  color: var(--ink-2);
  padding: 12px 12px;
  border-bottom: 2px solid transparent;
  margin-bottom: -1px;
  white-space: nowrap;
}

.tabs button.on {
  color: var(--ink);
  font-weight: 600;
  border-bottom-color: var(--accent);
}

.count {
  display: inline-block;
  background: var(--bg);
  color: var(--ink-2);
  border-radius: 999px;
  font-size: 10px;
  font-weight: 600;
  padding: 1px 7px;
  margin-left: 2px;
}

.tabs button.on .count {
  background: var(--soft);
  color: var(--ink);
}

.scroll {
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
  min-width: 900px;
}

th {
  text-align: left;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--ink-3);
  padding: 12px;
  border-bottom: 1px solid var(--line);
}

td {
  font-size: 12.5px;
  padding: 11px 12px;
  border-bottom: 1px solid var(--line);
  color: var(--ink);
  vertical-align: middle;
}

td p {
  margin: 0;
}

tbody tr {
  cursor: pointer;
}

tbody tr:hover {
  background: var(--soft-2);
}

.num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.id {
  font-weight: 600;
  white-space: nowrap;
}

.sub-line {
  font-size: 10.5px;
  color: var(--ink-3);
  margin-top: 1px !important;
  white-space: nowrap;
}

.container {
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.progress-cell {
  min-width: 150px;
}

.track {
  height: 8px;
  background: var(--bg);
  border-radius: 999px;
  overflow: hidden;
}

.bar {
  height: 100%;
  background: var(--chart);
  border-radius: 999px;
}

.ok {
  color: var(--status-good);
  font-weight: 600;
}

.bad {
  color: var(--status-bad);
  font-weight: 600;
}

.muted {
  color: var(--ink-3);
}

.chevron {
  color: var(--ink-3);
  font-size: 16px;
  width: 20px;
}

.pill {
  display: inline-block;
  font-size: 11px;
  font-weight: 600;
  border-radius: 999px;
  padding: 3px 10px;
  white-space: nowrap;
}

.pill.info { color: var(--status-info); background: var(--status-info-bg); }
.pill.warn { color: var(--status-warn); background: var(--status-warn-bg); }
.pill.good { color: var(--status-good); background: var(--status-good-bg); }
.pill.neutral { color: var(--status-neutral); background: var(--status-neutral-bg); }
.pill.muted-pill { color: var(--ink-3); background: var(--bg); }

.empty {
  text-align: center;
  color: var(--ink-3);
  padding: 28px;
}

.toast {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  background: var(--ink);
  color: #fff;
  font-size: 12.5px;
  font-weight: 500;
  border-radius: 10px;
  padding: 11px 18px;
  box-shadow: 0 8px 24px rgba(48, 56, 65, 0.3);
  z-index: 60;
}

.toast-enter-active,
.toast-leave-active {
  transition: opacity 0.2s, transform 0.2s;
}

.toast-enter-from,
.toast-leave-to {
  opacity: 0;
  transform: translate(-50%, 8px);
}
</style>
