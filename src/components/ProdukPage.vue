<script setup lang="ts">
import { computed, ref } from 'vue'
import { channelInitials, formatRupiah } from '../data/orders'
import {
  products,
  totalStock,
  stockState,
  type Product,
  type ProductCategory,
  type ProductStatus,
  type StockState,
} from '../data/products'
import ProductDrawer from './ProductDrawer.vue'
import AddProductPage from './AddProductPage.vue'
import { t } from '../i18n'

const statuses: Array<'Semua' | ProductStatus> = ['Semua', 'Aktif', 'Nonaktif', 'Draf']

const statusClass: Record<ProductStatus, string> = {
  Aktif: 'good',
  Nonaktif: 'neutral',
  Draf: 'warn',
}

const stockClass: Record<StockState, string> = {
  Aman: '',
  Menipis: 'warn-text',
  Habis: 'bad-text',
}

const categories: Array<'Semua Kategori' | ProductCategory> = [
  'Semua Kategori',
  'Kamera',
  'Aksesori',
  'Proteksi',
  'Daya',
  'Mounting',
]

const activeStatus = ref<'Semua' | ProductStatus>('Semua')
const category = ref<'Semua Kategori' | ProductCategory>('Semua Kategori')
const query = ref('')
const detail = ref<Product | null>(null)
const adding = ref(false)
const toast = ref('')
let toastTimer: ReturnType<typeof setTimeout> | undefined

const filtered = computed(() =>
  products.filter((p) => {
    if (activeStatus.value !== 'Semua' && p.status !== activeStatus.value) return false
    if (category.value !== 'Semua Kategori' && p.category !== category.value) return false
    const q = query.value.trim().toLowerCase()
    if (!q) return true
    return p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)
  }),
)

function count(s: 'Semua' | ProductStatus) {
  return s === 'Semua' ? products.length : products.filter((p) => p.status === s).length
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

function onProductCreated(product: Product) {
  adding.value = false
  showToast(t('ap.toastCreated', { name: product.name }))
  detail.value = product
}
</script>

<template>
  <div class="page">
    <AddProductPage v-if="adding" @back="adding = false" @created="onProductCreated" />

    <template v-else>
    <div class="card toolbar">
      <input v-model="query" type="search" :placeholder="t('products.search')" />
      <select v-model="category" aria-label="Filter kategori">
        <option v-for="c in categories" :key="c" :value="c">
          {{ c === 'Semua Kategori' ? t('products.allCategories') : t('cat.' + c) }}
        </option>
      </select>
      <div class="spacer"></div>
      <button class="ghost" @click="showToast(t('products.toastExport'))">{{ t('common.export') }}</button>
      <button class="cta" @click="adding = true">{{ t('products.add') }}</button>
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
          {{ s === 'Semua' ? t('common.all') : t('pstatus.' + s) }} <span class="count">{{ count(s) }}</span>
        </button>
      </div>

      <div class="scroll">
        <table>
          <thead>
            <tr>
              <th>{{ t('th.product') }}</th>
              <th>{{ t('th.category') }}</th>
              <th class="num">{{ t('th.price') }}</th>
              <th class="num">{{ t('th.stock') }}</th>
              <th>{{ t('th.channel') }}</th>
              <th>{{ t('th.status') }}</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in filtered" :key="p.sku" @click="detail = p">
              <td>
                <span class="product">
                  <span class="thumb" aria-hidden="true">{{ p.thumb }}</span>
                  <span>
                    <span class="name">{{ p.name }}</span>
                    <small>{{ p.sku }}</small>
                  </span>
                </span>
              </td>
              <td>{{ t('cat.' + p.category) }}</td>
              <td class="num price">{{ formatRupiah(p.price) }}</td>
              <td class="num">
                <span class="stock" :class="stockClass[stockState(p)]">{{ totalStock(p) }}</span>
                <small v-if="stockState(p) !== 'Aman'" class="stock-note" :class="stockClass[stockState(p)]">
                  {{ t('sstate.' + stockState(p)) }}
                </small>
              </td>
              <td>
                <span v-if="p.channels.length" class="channels">
                  <span v-for="c in p.channels.slice(0, 4)" :key="c" class="chip" :title="c" aria-hidden="true">
                    {{ channelInitials[c] }}
                  </span>
                  <small v-if="p.channels.length > 4">+{{ p.channels.length - 4 }}</small>
                </span>
                <small v-else class="none">{{ t('products.notListed') }}</small>
              </td>
              <td>
                <span class="pill" :class="statusClass[p.status]">{{ t('pstatus.' + p.status) }}</span>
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

    <ProductDrawer :product="detail" @close="detail = null" @action="onDrawerAction" />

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
  min-width: 820px;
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

.price {
  font-weight: 600;
  white-space: nowrap;
}

.stock {
  font-weight: 600;
}

.stock-note {
  display: block;
  font-size: 10px;
  font-weight: 600;
}

.warn-text {
  color: var(--status-warn);
}

.bad-text {
  color: var(--status-bad);
}

.channels {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.chip {
  width: 22px;
  height: 22px;
  border-radius: 6px;
  background: var(--soft);
  color: var(--ink);
  font-size: 9px;
  font-weight: 700;
  display: grid;
  place-items: center;
}

.channels small {
  font-size: 10.5px;
  color: var(--ink-3);
  margin-left: 2px;
}

.none {
  font-size: 11px;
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

.pill.good { color: var(--status-good); background: var(--status-good-bg); }
.pill.warn { color: var(--status-warn); background: var(--status-warn-bg); }
.pill.neutral { color: var(--status-neutral); background: var(--status-neutral-bg); }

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
