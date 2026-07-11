<script setup lang="ts">
import { computed, ref } from 'vue'
import { orders, channelInitials, formatRupiah, type OrderStatus } from '../data/orders'
import { t } from '../i18n'

const emit = defineEmits<{ (e: 'view-all'): void }>()

/** The dashboard shows only the most recent orders; the full list lives on the Pesanan screen. */
const recent = orders.slice(0, 8)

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

const active = ref<'Semua' | OrderStatus>('Semua')
const query = ref('')

const filtered = computed(() =>
  recent.filter((o) => {
    if (active.value !== 'Semua' && o.status !== active.value) return false
    const q = query.value.trim().toLowerCase()
    if (!q) return true
    return (
      o.id.toLowerCase().includes(q) ||
      o.customer.toLowerCase().includes(q) ||
      o.channel.toLowerCase().includes(q)
    )
  }),
)

function count(s: 'Semua' | OrderStatus) {
  return s === 'Semua' ? recent.length : recent.filter((o) => o.status === s).length
}
</script>

<template>
  <div class="card table-card">
    <div class="head">
      <div>
        <h3>{{ t('recent.title') }}</h3>
        <p class="sub">{{ t('recent.sub') }}</p>
      </div>
      <div class="actions">
        <input v-model="query" type="search" :placeholder="t('recent.search')" />
        <button class="view-all" @click="emit('view-all')">{{ t('recent.viewAll') }}</button>
      </div>
    </div>

    <div class="tabs" role="tablist">
      <button
        v-for="s in statuses"
        :key="s"
        role="tab"
        :aria-selected="active === s"
        :class="{ on: active === s }"
        @click="active = s"
      >
        {{ s === 'Semua' ? t('common.all') : t('status.' + s) }} <span class="count">{{ count(s) }}</span>
      </button>
    </div>

    <div class="scroll">
      <table>
        <thead>
          <tr>
            <th>{{ t('th.orderNo') }}</th>
            <th>{{ t('th.channel') }}</th>
            <th>{{ t('th.customer') }}</th>
            <th class="num">{{ t('th.items') }}</th>
            <th class="num">{{ t('th.total') }}</th>
            <th>{{ t('th.courier') }}</th>
            <th>{{ t('th.status') }}</th>
            <th>{{ t('th.date') }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="o in filtered" :key="o.id">
            <td class="id">{{ o.id }}</td>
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
            <td class="num">{{ o.items }}</td>
            <td class="num total">{{ formatRupiah(o.total) }}</td>
            <td>{{ o.courier }}</td>
            <td>
              <span class="pill" :class="statusClass[o.status]">{{ t('status.' + o.status) }}</span>
            </td>
            <td class="date">{{ o.date }}</td>
          </tr>
          <tr v-if="filtered.length === 0">
            <td colspan="8" class="empty">{{ t('common.noMatch') }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<style scoped>
.table-card {
  padding: 18px 20px;
}

.head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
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

.actions {
  display: flex;
  gap: 8px;
}

input {
  font-family: var(--font);
  font-size: 12px;
  color: var(--ink);
  border: 1px solid var(--line);
  border-radius: 8px;
  padding: 8px 12px;
  width: 220px;
  background: var(--card);
}

input:focus {
  outline: 2px solid var(--soft);
  border-color: var(--chart);
}

.view-all {
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--card);
  color: var(--ink);
  font-size: 12px;
  font-weight: 600;
  padding: 8px 14px;
  transition: background 0.15s;
}

.view-all:hover {
  background: var(--soft-2);
  border-color: var(--soft);
}

.tabs {
  display: flex;
  gap: 2px;
  border-bottom: 1px solid var(--line);
  margin-bottom: 4px;
  overflow-x: auto;
}

.tabs button {
  border: none;
  background: transparent;
  font-size: 12px;
  font-weight: 500;
  color: var(--ink-2);
  padding: 8px 12px 10px;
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
  padding: 10px 12px;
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

tbody tr:last-child td {
  border-bottom: none;
}

.num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.id {
  font-weight: 600;
  white-space: nowrap;
}

.total {
  font-weight: 600;
  white-space: nowrap;
}

.date {
  color: var(--ink-2);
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

.pill {
  display: inline-block;
  font-size: 11px;
  font-weight: 600;
  border-radius: 999px;
  padding: 3px 10px;
  white-space: nowrap;
}

.pill.info {
  color: var(--status-info);
  background: var(--status-info-bg);
}

.pill.warn {
  color: var(--status-warn);
  background: var(--status-warn-bg);
}

.pill.neutral {
  color: var(--status-neutral);
  background: var(--status-neutral-bg);
}

.pill.good {
  color: var(--status-good);
  background: var(--status-good-bg);
}

.pill.bad {
  color: var(--status-bad);
  background: var(--status-bad-bg);
}

.empty {
  text-align: center;
  color: var(--ink-3);
  padding: 28px;
}
</style>
