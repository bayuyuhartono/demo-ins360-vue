<script setup lang="ts">
import { computed, ref } from 'vue'
import { channelInitials } from '../data/orders'
import {
  claims,
  claimsInProcess,
  checkWarranty,
  formatDemoDate,
  sampleImeis,
  WARRANTY_DAYS,
  type Claim,
  type ClaimStatus,
  type WarrantyInfo,
} from '../data/claims'
import StatCard from './StatCard.vue'
import ClaimDrawer from './ClaimDrawer.vue'
import ServiceProcessStation from './ServiceProcessStation.vue'
import NewClaimDrawer from './NewClaimDrawer.vue'
import { t } from '../i18n'

const statuses: Array<'Semua' | ClaimStatus> = [
  'Semua',
  'Klaim Diterima',
  'Unit Diterima',
  'Diagnosa',
  'Diproses',
  'Dikirim',
  'Selesai',
  'Ditolak',
]

const statusClass: Record<ClaimStatus, string> = {
  'Klaim Diterima': 'info',
  'Unit Diterima': 'neutral',
  Diagnosa: 'warn',
  Diproses: 'info',
  Dikirim: 'neutral',
  Selesai: 'good',
  Ditolak: 'bad',
}

const activeStatus = ref<'Semua' | ClaimStatus>('Semua')
const query = ref('')
const detail = ref<Claim | null>(null)
const processing = ref<Claim | null>(null)
const showNewClaim = ref(false)
const toast = ref('')
let toastTimer: ReturnType<typeof setTimeout> | undefined

// Warranty check widget
const imeiInput = ref('')
const checked = ref(false)
const result = ref<WarrantyInfo | null>(null)

function runCheck(imei?: string) {
  if (imei) imeiInput.value = imei
  if (!imeiInput.value.trim()) return
  result.value = checkWarranty(imeiInput.value)
  checked.value = true
}

const newDeviceCount = computed(() => claims.filter((c) => c.outcome === 'Tukar Baru').length)

const filtered = computed(() =>
  claims.filter((c) => {
    if (activeStatus.value !== 'Semua' && c.status !== activeStatus.value) return false
    const q = query.value.trim().toLowerCase()
    if (!q) return true
    return (
      c.id.toLowerCase().includes(q) ||
      c.imei.includes(q) ||
      c.customer.toLowerCase().includes(q) ||
      c.product.toLowerCase().includes(q)
    )
  }),
)

function count(s: 'Semua' | ClaimStatus) {
  return s === 'Semua' ? claims.length : claims.filter((c) => c.status === s).length
}

function showToast(message: string) {
  toast.value = message
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (toast.value = ''), 2600)
}

function openProcess() {
  processing.value = detail.value
  detail.value = null
}

function onClaimCreated(claim: Claim) {
  showNewClaim.value = false
  showToast(t('nc.toastCreated', { id: claim.id }))
  processing.value = claim
}
</script>

<template>
  <div class="page">
    <ServiceProcessStation v-if="processing" :claim="processing" @back="processing = null" @action="showToast" />

    <template v-else>
    <div class="card check">
      <div class="check-head">
        <div>
          <h3>{{ t('sc.checkTitle') }}</h3>
          <p class="sub">{{ t('sc.checkSub') }}</p>
        </div>
      </div>
      <div class="check-row">
        <input
          v-model="imeiInput"
          :placeholder="t('sc.placeholder')"
          @keyup.enter="runCheck()"
        />
        <button class="cta" @click="runCheck()">{{ t('sc.check') }}</button>
        <p class="try">
          {{ t('sc.try') }}
          <button v-for="s in sampleImeis" :key="s" class="sample" @click="runCheck(s)">{{ s }}</button>
        </p>
      </div>

      <div v-if="checked && result" class="result found">
        <div class="result-info">
          <p class="strong">{{ result.product }}</p>
          <p class="muted">
            {{ t('sc.soldVia') }} {{ result.channel }} · {{ result.customer }} ·
            {{ t('sc.saleDate') }} {{ result.saleDate.split(',')[0] }}
          </p>
          <div class="meter">
            <div class="meter-fill" :style="{ width: (result.remainingDays / WARRANTY_DAYS) * 100 + '%' }"></div>
          </div>
          <p class="muted">
            <strong class="ok">{{ t('sc.warrantyActive') }}</strong> —
            {{ t('sc.remainingDays', { d: result.remainingDays, total: WARRANTY_DAYS }) }},
            {{ t('sc.activeUntil', { date: formatDemoDate(result.endDate) }) }}
          </p>
        </div>
      </div>
      <div v-else-if="checked" class="result not-found">
        <p>{{ t('sc.notFound') }}</p>
      </div>
    </div>

    <section class="stats">
      <StatCard :label="t('sc.claimsMonth')" :value="String(claims.length)" />
      <StatCard :label="t('sc.inProcess')" :value="String(claimsInProcess)" />
      <StatCard :label="t('sc.newDeviceSwaps')" :value="String(newDeviceCount)" />
      <StatCard :label="t('sc.avgResolution')" :value="t('sc.avgResolutionVal')" />
    </section>

    <div class="card table-card">
      <div class="table-head">
        <input v-model="query" type="search" :placeholder="t('sc.searchClaims')" class="search" />
        <button class="cta small" @click="showNewClaim = true">{{ t('sc.newClaim') }}</button>
      </div>

      <div class="tabs" role="tablist">
        <button
          v-for="s in statuses"
          :key="s"
          role="tab"
          :aria-selected="activeStatus === s"
          :class="{ on: activeStatus === s }"
          @click="activeStatus = s"
        >
          {{ s === 'Semua' ? t('common.all') : t('cstatus.' + s) }}
          <span class="count">{{ count(s) }}</span>
        </button>
      </div>

      <div class="scroll">
        <table>
          <thead>
            <tr>
              <th>{{ t('sc.thClaim') }}</th>
              <th>{{ t('th.product') }}</th>
              <th>{{ t('th.customer') }}</th>
              <th>{{ t('sc.thDefect') }}</th>
              <th>{{ t('sc.thOutcome') }}</th>
              <th>{{ t('th.status') }}</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in filtered" :key="c.id" @click="detail = c">
              <td>
                <p class="id">{{ c.id }}</p>
                <p class="sub-line">{{ c.created }}</p>
              </td>
              <td>
                <p class="pname">{{ c.product }}</p>
                <p class="sub-line mono">{{ c.imei }}</p>
              </td>
              <td>
                <span class="channel">
                  <span class="chip" aria-hidden="true">{{ channelInitials[c.channel] }}</span>
                  <span>
                    {{ c.customer }}
                    <small>{{ c.channel }}</small>
                  </span>
                </span>
              </td>
              <td class="defect">{{ c.defect }}</td>
              <td>
                <span v-if="c.outcome" class="pill" :class="c.outcome === 'Tukar Baru' ? 'info' : 'neutral'">
                  {{ t('outcome.' + c.outcome) }}
                </span>
                <span v-else class="none">—</span>
              </td>
              <td>
                <span class="pill" :class="statusClass[c.status]">{{ t('cstatus.' + c.status) }}</span>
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

    <ClaimDrawer :claim="detail" @close="detail = null" @process="openProcess" />
    <NewClaimDrawer :open="showNewClaim" @close="showNewClaim = false" @created="onClaimCreated" />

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

/* Warranty check */
.check {
  padding: 18px 20px;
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

.check-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-top: 12px;
  flex-wrap: wrap;
}

.check-row input {
  font-family: var(--font);
  font-size: 13px;
  color: var(--ink);
  border: 2px solid var(--chart);
  border-radius: 10px;
  padding: 10px 14px;
  width: 300px;
  background: var(--card);
  font-variant-numeric: tabular-nums;
}

.check-row input:focus {
  outline: 3px solid var(--soft);
}

.try {
  margin: 0;
  font-size: 11.5px;
  color: var(--ink-3);
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.sample {
  border: 1px solid var(--line);
  background: var(--bg);
  color: var(--ink-2);
  font-family: var(--font);
  font-size: 11px;
  border-radius: 6px;
  padding: 3px 8px;
  font-variant-numeric: tabular-nums;
}

.sample:hover {
  border-color: var(--chart);
  color: var(--ink);
}

.result {
  margin-top: 14px;
  border-radius: 10px;
  padding: 14px 16px;
}

.result.found {
  background: var(--status-good-bg);
}

.result.not-found {
  background: var(--status-bad-bg);
}

.result.not-found p {
  margin: 0;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--status-bad);
}

.strong {
  margin: 0;
  font-size: 13.5px;
  font-weight: 700;
  color: var(--ink);
}

.muted {
  margin: 3px 0 0;
  font-size: 12px;
  color: var(--ink-2);
}

.ok {
  color: var(--status-good);
}

.meter {
  height: 8px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.7);
  overflow: hidden;
  margin-top: 10px;
  max-width: 420px;
}

.meter-fill {
  height: 100%;
  background: var(--status-good);
  border-radius: 999px;
}

/* Stats */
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

/* Table */
.table-card {
  padding: 14px 20px;
}

.table-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 6px;
  flex-wrap: wrap;
}

.search {
  font-family: var(--font);
  font-size: 12px;
  color: var(--ink);
  border: 1px solid var(--line);
  border-radius: 8px;
  padding: 9px 12px;
  width: 280px;
  background: var(--card);
}

.search:focus {
  outline: 2px solid var(--soft);
  border-color: var(--chart);
}

.cta {
  border: none;
  border-radius: 8px;
  background: var(--accent);
  color: var(--ink);
  font-family: var(--font);
  font-size: 13px;
  font-weight: 700;
  padding: 10px 18px;
  transition: filter 0.15s;
}

.cta.small {
  font-size: 12px;
  padding: 9px 14px;
}

.cta:hover {
  filter: brightness(0.95);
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
  padding: 12px 10px;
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
  min-width: 940px;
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

.mono {
  font-variant-numeric: tabular-nums;
}

.pname {
  max-width: 210px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-weight: 500;
}

.defect {
  max-width: 220px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: var(--ink-2);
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

.none {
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
.pill.neutral { color: var(--status-neutral); background: var(--status-neutral-bg); }
.pill.good { color: var(--status-good); background: var(--status-good-bg); }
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
