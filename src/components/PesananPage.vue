<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  orders,
  channelInitials,
  formatRupiah,
  type Channel,
  type Order,
  type OrderStatus,
} from '../data/orders'
import OrderDrawer from './OrderDrawer.vue'
import { t, fmtN } from '../i18n'

const statuses: Array<'Semua' | OrderStatus> = [
  'Semua',
  'Baru',
  'Siap Kirim',
  'Dikirim',
  'Selesai',
  'Dibatalkan',
]

const statusClass: Record<OrderStatus, string> = {
  Baru: 'info',
  'Siap Kirim': 'warn',
  Dikirim: 'neutral',
  Selesai: 'good',
  Dibatalkan: 'bad',
}

const channels: Array<'Semua Channel' | Channel> = [
  'Semua Channel',
  'Shopee',
  'Tokopedia',
  'TikTok Shop',
  'Webstore',
  'Sales',
  'Konsinyasi',
  'Authorized Dealer',
]

const activeStatus = ref<'Semua' | OrderStatus>('Semua')
const channel = ref<'Semua Channel' | Channel>('Semua Channel')
const query = ref('')
const page = ref(1)
const perPage = 10

const selected = ref<Set<string>>(new Set())
const detail = ref<Order | null>(null)
const toast = ref('')
let toastTimer: ReturnType<typeof setTimeout> | undefined

const filtered = computed(() =>
  orders.filter((o) => {
    if (activeStatus.value !== 'Semua' && o.status !== activeStatus.value) return false
    if (channel.value !== 'Semua Channel' && o.channel !== channel.value) return false
    const q = query.value.trim().toLowerCase()
    if (!q) return true
    return (
      o.id.toLowerCase().includes(q) ||
      o.customer.toLowerCase().includes(q) ||
      (o.awb ?? '').toLowerCase().includes(q) ||
      o.products.some((p) => p.name.toLowerCase().includes(q))
    )
  }),
)

const pageCount = computed(() => Math.max(1, Math.ceil(filtered.value.length / perPage)))
const paged = computed(() => filtered.value.slice((page.value - 1) * perPage, page.value * perPage))

watch([activeStatus, channel, query], () => {
  page.value = 1
  selected.value = new Set()
})

function count(s: 'Semua' | OrderStatus) {
  return s === 'Semua' ? orders.length : orders.filter((o) => o.status === s).length
}

const allChecked = computed(
  () => paged.value.length > 0 && paged.value.every((o) => selected.value.has(o.id)),
)

function toggleAll() {
  const next = new Set(selected.value)
  if (allChecked.value) {
    paged.value.forEach((o) => next.delete(o.id))
  } else {
    paged.value.forEach((o) => next.add(o.id))
  }
  selected.value = next
}

function toggle(id: string) {
  const next = new Set(selected.value)
  next.has(id) ? next.delete(id) : next.add(id)
  selected.value = next
}

function showToast(message: string) {
  toast.value = message
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (toast.value = ''), 2600)
}

function bulk(action: string) {
  showToast(`${selected.value.size} ${t('unit.orders')}: ${action}`)
  selected.value = new Set()
}

function onDrawerAction(message: string) {
  detail.value = null
  showToast(message)
}
</script>

<template>
  <div class="page">
    <div class="card toolbar">
      <input v-model="query" type="search" :placeholder="t('orders.search')" />
      <select v-model="channel" aria-label="Filter channel">
        <option v-for="c in channels" :key="c" :value="c">
          {{ c === 'Semua Channel' ? t('orders.allChannels') : c }}
        </option>
      </select>
      <select>
        <option>{{ t('common.last30') }}</option>
        <option>{{ t('common.last7') }}</option>
        <option>{{ t('common.today') }}</option>
        <option>{{ t('common.allTime') }}</option>
      </select>
      <div class="spacer"></div>
      <!-- <button class="ghost">{{ t('common.export') }}</button> -->
      <!-- <button class="cta">{{ t('orders.manual') }}</button> -->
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
          {{ s === 'Semua' ? t('common.all') : t('status.' + s) }} <span class="count">{{ count(s) }}</span>
        </button>
      </div>

      <div v-if="selected.size > 0" class="bulk">
        <p><strong>{{ selected.size }}</strong> {{ t('bulk.selectedSuffix') }}</p>
        <button @click="bulk(t('toast.processed'))">{{ t('bulk.process') }}</button>
        <button @click="bulk(t('toast.labelsPrinted'))">{{ t('bulk.printLabel') }}</button>
        <button @click="bulk(t('toast.pickupRequested'))">{{ t('bulk.pickup') }}</button>
        <button class="link" @click="selected = new Set()">{{ t('common.cancel') }}</button>
      </div>

      <div class="scroll">
        <table>
          <thead>
            <tr>
              <th class="check">
                <input type="checkbox" :checked="allChecked" aria-label="Pilih semua" @change="toggleAll" />
              </th>
              <th>{{ t('th.orderNo') }}</th>
              <th>{{ t('th.channel') }}</th>
              <th>{{ t('th.customer') }}</th>
              <th>{{ t('th.product') }}</th>
              <th class="num">{{ t('th.total') }}</th>
              <th>{{ t('th.courier') }}</th>
              <th>{{ t('th.status') }}</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="o in paged" :key="o.id" @click="detail = o">
              <td class="check" @click.stop>
                <input
                  type="checkbox"
                  :checked="selected.has(o.id)"
                  :aria-label="`Pilih ${o.id}`"
                  @change="toggle(o.id)"
                />
              </td>
              <td>
                <p class="id">{{ o.id }}</p>
                <p class="sub-line">{{ o.date }}</p>
                <p v-if="o.po" class="sub-line">{{ o.po }}</p>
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
                  {{ t('orders.moreProducts', { n: o.products.length - 1 }) }} · {{ o.items }} {{ t('unit.items') }}
                </p>
                <p v-else class="sub-line">{{ o.items }} {{ t('unit.items') }}</p>
              </td>
              <td class="num total">{{ formatRupiah(o.total) }}</td>
              <td>
                <p class="courier">{{ o.courier }}</p>
                <p class="sub-line">{{ o.awb ?? '—' }}</p>
              </td>
              <td>
                <span class="pill" :class="statusClass[o.status]">{{ t('status.' + o.status) }}</span>
              </td>
              <td class="chevron" aria-hidden="true">›</td>
            </tr>
            <tr v-if="paged.length === 0">
              <td colspan="9" class="empty">{{ t('common.noMatch') }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="pager">
        <p>
          {{ t('orders.showing', {
            from: filtered.length === 0 ? 0 : (page - 1) * perPage + 1,
            to: Math.min(page * perPage, filtered.length),
            total: fmtN(filtered.length),
          }) }}
        </p>
        <div class="pages">
          <button :disabled="page === 1" @click="page--">‹</button>
          <button
            v-for="p in pageCount"
            :key="p"
            :class="{ on: page === p }"
            @click="page = p"
          >
            {{ p }}
          </button>
          <button :disabled="page === pageCount" @click="page++">›</button>
        </div>
      </div>
    </div>

    <OrderDrawer :order="detail" @close="detail = null" @action="onDrawerAction" />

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

/* Toolbar */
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

/* Table card */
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

/* Bulk action bar */
.bulk {
  display: flex;
  align-items: center;
  gap: 8px;
  background: var(--soft-2);
  border: 1px solid var(--soft);
  border-radius: 8px;
  padding: 8px 12px;
  margin: 10px 0 2px;
}

.bulk p {
  margin: 0;
  font-size: 12px;
  color: var(--ink);
  flex: 1;
}

.bulk button {
  border: 1px solid var(--soft);
  background: var(--card);
  color: var(--ink);
  font-family: var(--font);
  font-size: 11.5px;
  font-weight: 600;
  border-radius: 7px;
  padding: 6px 12px;
}

.bulk button:hover {
  border-color: var(--chart);
}

.bulk .link {
  border: none;
  background: transparent;
  color: var(--ink-2);
  font-weight: 500;
}

/* Table */
.scroll {
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
  min-width: 960px;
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

.check {
  width: 34px;
}

input[type='checkbox'] {
  accent-color: var(--chart);
  width: 15px;
  height: 15px;
  cursor: pointer;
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

.product {
  max-width: 200px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.total {
  font-weight: 600;
  white-space: nowrap;
}

.courier {
  white-space: nowrap;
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

.pill.info { color: var(--status-info); background: var(--status-info-bg); }
.pill.warn { color: var(--status-warn); background: var(--status-warn-bg); }
.pill.neutral { color: var(--status-neutral); background: var(--status-neutral-bg); }
.pill.good { color: var(--status-good); background: var(--status-good-bg); }
.pill.bad { color: var(--status-bad); background: var(--status-bad-bg); }

.empty {
  text-align: center;
  color: var(--ink-3);
  padding: 28px;
}

/* Pagination */
.pager {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding-top: 12px;
  flex-wrap: wrap;
}

.pager p {
  margin: 0;
  font-size: 12px;
  color: var(--ink-2);
}

.pages {
  display: flex;
  gap: 4px;
}

.pages button {
  min-width: 28px;
  height: 28px;
  border: 1px solid var(--line);
  background: var(--card);
  color: var(--ink-2);
  font-family: var(--font);
  font-size: 12px;
  font-weight: 600;
  border-radius: 7px;
}

.pages button.on {
  background: var(--ink);
  border-color: var(--ink);
  color: #fff;
}

.pages button:disabled {
  opacity: 0.4;
  cursor: default;
}

/* Toast */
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
