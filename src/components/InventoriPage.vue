<script setup lang="ts">
import { computed, ref } from 'vue'
import { formatCompactRupiah } from '../data/orders'
import {
  products,
  totalStock,
  totalAllocated,
  available,
  rejectStock,
  stockState,
  inventoryValue,
  type Product,
  type StockState,
  type WarehouseKey,
} from '../data/products'
import StatCard from './StatCard.vue'
import { t } from '../i18n'

const states: Array<'Semua' | StockState> = ['Semua', 'Aman', 'Menipis', 'Habis']

const stateClass: Record<StockState, string> = {
  Aman: 'good',
  Menipis: 'warn',
  Habis: 'bad',
}

const warehouses: Array<'Semua Gudang' | WarehouseKey> = ['Semua Gudang', 'jkt', 'sby', 'rej']

const activeState = ref<'Semua' | StockState>('Semua')
const warehouse = ref<'Semua Gudang' | WarehouseKey>('Semua Gudang')
const query = ref('')
const toast = ref('')
let toastTimer: ReturnType<typeof setTimeout> | undefined

const allWarehouses = computed(() => warehouse.value === 'Semua Gudang')

function stockOf(p: Product) {
  return allWarehouses.value
    ? totalStock(p)
    : (p.warehouses[warehouse.value as WarehouseKey]?.stock ?? 0)
}

function allocatedOf(p: Product) {
  return allWarehouses.value
    ? totalAllocated(p)
    : (p.warehouses[warehouse.value as WarehouseKey]?.allocated ?? 0)
}

function availableOf(p: Product) {
  return allWarehouses.value ? available(p) : stockOf(p) - allocatedOf(p)
}

const filtered = computed(() =>
  products.filter((p) => {
    if (activeState.value !== 'Semua' && stockState(p) !== activeState.value) return false
    const q = query.value.trim().toLowerCase()
    if (!q) return true
    return p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)
  }),
)

function count(s: 'Semua' | StockState) {
  return s === 'Semua' ? products.length : products.filter((p) => stockState(p) === s).length
}

function showToast(message: string) {
  toast.value = message
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (toast.value = ''), 2600)
}
</script>

<template>
  <div class="page">
    <section class="stats">
      <StatCard :label="t('inv.totalSku')" :value="String(products.length)" />
      <StatCard :label="t('inv.value')" :value="formatCompactRupiah(inventoryValue)" />
      <StatCard :label="t('inv.low')" :value="String(count('Menipis'))" />
      <StatCard :label="t('inv.out')" :value="String(count('Habis'))" />
    </section>

    <div class="card toolbar">
      <input v-model="query" type="search" :placeholder="t('products.search')" />
      <select v-model="warehouse" aria-label="Filter gudang">
        <option v-for="w in warehouses" :key="w" :value="w">
          {{ w === 'Semua Gudang' ? t('inv.allWh') : t('wh.' + w) }}
        </option>
      </select>
      <div class="spacer"></div>
      <button class="ghost" @click="showToast(t('inv.toastTransfer'))">{{ t('inv.transfer') }}</button>
      <button class="cta" @click="showToast(t('inv.toastAdjust'))">{{ t('inv.adjust') }}</button>
    </div>

    <div class="card table-card">
      <div class="tabs" role="tablist">
        <button
          v-for="s in states"
          :key="s"
          role="tab"
          :aria-selected="activeState === s"
          :class="{ on: activeState === s }"
          @click="activeState = s"
        >
          {{ s === 'Semua' ? t('common.all') : t('sstate.' + s) }} <span class="count">{{ count(s) }}</span>
        </button>
      </div>

      <div class="scroll">
        <table>
          <thead>
            <tr>
              <th>{{ t('th.product') }}</th>
              <template v-if="allWarehouses">
                <th class="num">{{ t('whShort.jkt') }}</th>
                <th class="num">{{ t('whShort.sby') }}</th>
                <th class="num">{{ t('inv.thReject') }}</th>
                <th class="num">{{ t('inv.thSellable') }}</th>
              </template>
              <th v-else class="num">{{ t('th.stock') }}</th>
              <th class="num">{{ t('inv.thAllocated') }}</th>
              <th class="num">{{ t('inv.thAvailable') }}</th>
              <th class="num">{{ t('inv.thMin') }}</th>
              <th>{{ t('th.status') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in filtered" :key="p.sku">
              <td>
                <span class="product">
                  <span class="thumb" aria-hidden="true">{{ p.thumb }}</span>
                  <span>
                    <span class="name">{{ p.name }}</span>
                    <small>{{ p.sku }}</small>
                  </span>
                </span>
              </td>
              <template v-if="allWarehouses">
                <td class="num">{{ p.warehouses.jkt.stock }}</td>
                <td class="num">{{ p.warehouses.sby.stock }}</td>
                <td class="num" :class="rejectStock(p) > 0 ? 'rej' : 'muted'">{{ rejectStock(p) }}</td>
                <td class="num strong">{{ totalStock(p) }}</td>
              </template>
              <td v-else class="num strong">{{ stockOf(p) }}</td>
              <td class="num muted">{{ allocatedOf(p) }}</td>
              <td class="num strong">{{ availableOf(p) }}</td>
              <td class="num muted">{{ p.minStock }}</td>
              <td>
                <span class="pill" :class="stateClass[stockState(p)]">{{ t('sstate.' + stockState(p)) }}</span>
              </td>
            </tr>
            <tr v-if="filtered.length === 0">
              <td colspan="8" class="empty">{{ t('common.noMatch') }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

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
  min-width: 860px;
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

tbody tr:hover {
  background: var(--soft-2);
}

.num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.strong {
  font-weight: 700;
}

.muted {
  color: var(--ink-2);
}

.rej {
  color: var(--status-bad);
  font-weight: 600;
}

.product {
  display: flex;
  align-items: center;
  gap: 10px;
  white-space: nowrap;
}

.thumb {
  width: 32px;
  height: 32px;
  flex-shrink: 0;
  border-radius: 8px;
  background: var(--soft);
  color: var(--ink);
  font-size: 11px;
  font-weight: 700;
  display: grid;
  place-items: center;
}

.name {
  display: block;
  font-weight: 600;
}

.product small {
  display: block;
  font-size: 10.5px;
  color: var(--ink-3);
}

.pill {
  display: inline-block;
  font-size: 11px;
  font-weight: 600;
  border-radius: 999px;
  padding: 3px 10px;
  white-space: nowrap;
}

.pill.good { color: var(--status-good); background: var(--status-good-bg); }
.pill.warn { color: var(--status-warn); background: var(--status-warn-bg); }
.pill.bad { color: var(--status-bad); background: var(--status-bad-bg); }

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
