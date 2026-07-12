<script setup lang="ts">
import { computed, ref } from 'vue'
import { channelInitials, type Order } from '../data/orders'
import { packingQueue, packedCount, skippedCount, avgPackingSeconds, formatDuration } from '../data/packing'
import StatCard from './StatCard.vue'
import PackingStation from './PackingStation.vue'
import { t } from '../i18n'

const query = ref('')
const packing = ref<Order | null>(null)
const toast = ref('')
let toastTimer: ReturnType<typeof setTimeout> | undefined

const filtered = computed(() =>
  packingQueue.value.filter((o) => {
    const q = query.value.trim().toLowerCase()
    if (!q) return true
    return (
      o.id.toLowerCase().includes(q) ||
      o.customer.toLowerCase().includes(q) ||
      o.courier.toLowerCase().includes(q)
    )
  }),
)

function showToast(message: string) {
  toast.value = message
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (toast.value = ''), 2600)
}

function onStationAction(message: string) {
  showToast(message)
}

function packingStatus(o: Order): 'pending' | 'recorded' | 'skipped' {
  if (!o.packing) return 'pending'
  return o.packing.skipped ? 'skipped' : 'recorded'
}
</script>

<template>
  <div class="page">
    <PackingStation v-if="packing" :order="packing" @back="packing = null" @action="onStationAction" />

    <template v-else>
      <section class="stats">
        <StatCard :label="t('pk.queue')" :value="String(packingQueue.length)" />
        <StatCard :label="t('pk.packedToday')" :value="String(packedCount)" />
        <StatCard :label="t('pk.skippedToday')" :value="String(skippedCount)" />
        <StatCard :label="t('pk.avgTime')" :value="formatDuration(avgPackingSeconds)" />
      </section>

      <div class="card toolbar">
        <input v-model="query" type="search" :placeholder="t('pk.search')" />
      </div>

      <div class="card table-card">
        <div class="scroll">
          <table>
            <thead>
              <tr>
                <th>{{ t('th.orderNo') }}</th>
                <th>{{ t('th.channel') }}</th>
                <th>{{ t('th.customer') }}</th>
                <th>{{ t('th.product') }}</th>
                <th>{{ t('th.courier') }}</th>
                <th>{{ t('th.status') }}</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="o in filtered" :key="o.id" @click="packing = o">
                <td>
                  <p class="id">{{ o.id }}</p>
                  <p class="sub-line">{{ o.date }}</p>
                </td>
                <td>
                  <span class="channel">
                    <span class="chip" aria-hidden="true">{{ channelInitials[o.channel] }}</span>
                    <span>
                      {{ o.channel }}
                      <small>{{ o.store }}</small>
                    </span>
                  </span>
                </td>
                <td>{{ o.customer }}</td>
                <td>
                  <p class="product">{{ o.products[0].name }}</p>
                  <p v-if="o.products.length > 1" class="sub-line">
                    {{ t('orders.moreProducts', { n: o.products.length - 1 }) }}
                  </p>
                </td>
                <td>{{ o.courier }}</td>
                <td>
                  <span class="pill" :class="packingStatus(o)">
                    {{ t('pk.' + packingStatus(o) + 'Pill') }}
                  </span>
                </td>
                <td class="chevron" aria-hidden="true">›</td>
              </tr>
              <tr v-if="filtered.length === 0">
                <td colspan="7" class="empty">{{ t('common.noMatch') }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>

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
  padding: 12px 16px;
}

.toolbar input {
  font-family: var(--font);
  font-size: 12px;
  color: var(--ink);
  border: 1px solid var(--line);
  border-radius: 8px;
  padding: 9px 12px;
  width: 320px;
  background: var(--card);
}

.toolbar input:focus {
  outline: 2px solid var(--soft);
  border-color: var(--chart);
}

.table-card {
  padding: 6px 20px 14px;
}

.scroll {
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
  min-width: 760px;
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

.product {
  max-width: 220px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.channel {
  display: flex;
  align-items: center;
  gap: 8px;
  white-space: nowrap;
}

.channel small {
  display: block;
  font-size: 10.5px;
  color: var(--ink-3);
}

.chip {
  width: 26px;
  height: 26px;
  flex-shrink: 0;
  border-radius: 7px;
  background: var(--soft);
  color: var(--ink);
  font-size: 10px;
  font-weight: 700;
  display: grid;
  place-items: center;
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

.pill.pending {
  color: var(--ink-3);
  background: var(--bg);
}

.pill.recorded {
  color: var(--status-good);
  background: var(--status-good-bg);
}

.pill.skipped {
  color: var(--status-warn);
  background: var(--status-warn-bg);
}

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
