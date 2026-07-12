<script setup lang="ts">
import { computed } from 'vue'
import { channelInitials } from '../data/orders'
import { checkWarranty, formatDemoDate, WARRANTY_DAYS, type Claim, type ClaimStatus } from '../data/claims'
import { t } from '../i18n'

const props = defineProps<{ claim: Claim | null }>()
const emit = defineEmits<{ (e: 'close'): void; (e: 'process'): void }>()

const statusClass: Record<ClaimStatus, string> = {
  'Klaim Diterima': 'info',
  'Unit Diterima': 'neutral',
  Diagnosa: 'warn',
  Diproses: 'info',
  Dikirim: 'neutral',
  Selesai: 'good',
  Ditolak: 'bad',
}

const stages: ClaimStatus[] = [
  'Klaim Diterima',
  'Unit Diterima',
  'Diagnosa',
  'Diproses',
  'Dikirim',
  'Selesai',
]

const warranty = computed(() => (props.claim ? checkWarranty(props.claim.imei) : null))

const doneCount = computed(() => {
  const c = props.claim
  if (!c) return 0
  if (c.status === 'Ditolak') return 3
  return stages.indexOf(c.status) + 1
})

/** Whether there's still a process step to run — hides the footer once fully closed. */
const canProcess = computed(() => {
  const c = props.claim
  if (!c) return false
  if (c.status === 'Selesai') return false
  if (c.status === 'Ditolak' && c.returnedWithoutRepair) return false
  return true
})
</script>

<template>
  <Teleport to="body">
    <Transition name="drawer">
      <div v-if="claim" class="overlay" @click.self="emit('close')">
        <aside class="drawer" role="dialog" aria-modal="true" :aria-label="claim.id">
          <header>
            <div>
              <p class="id">{{ claim.id }}</p>
              <p class="date">{{ claim.created }}</p>
            </div>
            <span v-if="claim.outcome" class="pill" :class="claim.outcome === 'Tukar Baru' ? 'info' : 'neutral'">
              {{ t('outcome.' + claim.outcome) }}
            </span>
            <span class="pill" :class="statusClass[claim.status]">{{ t('cstatus.' + claim.status) }}</span>
            <button class="close" aria-label="Close" @click="emit('close')">✕</button>
          </header>

          <div class="body">
            <section>
              <h4>{{ t('cd.unit') }}</h4>
              <p class="strong">{{ claim.product }}</p>
              <p class="muted mono">{{ t('cd.imei') }} {{ claim.imei }}</p>
              <p v-if="claim.newImei" class="muted mono new-imei">
                {{ t('cd.newImei') }}: {{ claim.newImei }}
              </p>
              <div class="sale-row">
                <span class="chip" aria-hidden="true">{{ channelInitials[claim.channel] }}</span>
                <p class="muted">{{ t('sc.soldVia') }} {{ claim.channel }} · {{ t('sc.saleDate') }} {{ claim.saleDate }}</p>
              </div>
              <template v-if="warranty">
                <div class="meter">
                  <div class="meter-fill" :style="{ width: (warranty.remainingDays / WARRANTY_DAYS) * 100 + '%' }"></div>
                </div>
                <p class="muted">
                  {{ t('sc.remainingDays', { d: warranty.remainingDays, total: WARRANTY_DAYS }) }} ·
                  {{ t('sc.activeUntil', { date: formatDemoDate(warranty.endDate) }) }}
                </p>
              </template>
            </section>

            <section>
              <h4>{{ t('od.customer') }}</h4>
              <p class="strong">{{ claim.customer }}</p>
              <p class="muted">{{ claim.phone }}</p>
            </section>

            <section>
              <h4>{{ t('cd.defect') }}</h4>
              <p class="strong">{{ claim.defect }}</p>
              <p v-if="claim.outcome === 'Tukar Baru'" class="tb-note">{{ t('cd.tbNote') }}</p>
            </section>

            <section>
              <h4>{{ t('od.history') }}</h4>
              <ol class="timeline" :class="{ cancelled: claim.status === 'Ditolak' }">
                <li v-for="(stage, i) in stages" :key="stage" :class="{ done: i < doneCount }">
                  {{ t('cstatus.' + stage) }}
                  <span v-if="stage === 'Diagnosa' && claim.outcome && i < doneCount" class="decision">
                    — {{ t('cd.decision', { o: t('outcome.' + claim.outcome) }) }}
                  </span>
                </li>
                <li v-if="claim.status === 'Ditolak'" class="cancel">{{ t('cstatus.Ditolak') }}</li>
              </ol>
            </section>
          </div>

          <footer v-if="canProcess">
            <button class="cta" @click="emit('process')">{{ t('ca.processClaim') }}</button>
          </footer>
        </aside>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.overlay {
  position: fixed;
  inset: 0;
  background: rgba(48, 56, 65, 0.4);
  z-index: 40;
}

.drawer {
  position: absolute;
  top: 0;
  right: 0;
  height: 100%;
  width: 410px;
  max-width: 92vw;
  background: var(--card);
  display: flex;
  flex-direction: column;
  box-shadow: -8px 0 32px rgba(48, 56, 65, 0.18);
  font-family: var(--font);
}

.drawer-enter-active,
.drawer-leave-active {
  transition: opacity 0.2s;
}

.drawer-enter-active .drawer,
.drawer-leave-active .drawer {
  transition: transform 0.25s ease;
}

.drawer-enter-from,
.drawer-leave-to {
  opacity: 0;
}

.drawer-enter-from .drawer,
.drawer-leave-to .drawer {
  transform: translateX(100%);
}

header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 18px 20px;
  border-bottom: 1px solid var(--line);
}

header > div {
  flex: 1;
}

.id {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
  color: var(--ink);
}

.date {
  margin: 2px 0 0;
  font-size: 11.5px;
  color: var(--ink-3);
}

.close {
  border: none;
  background: var(--bg);
  color: var(--ink-2);
  width: 28px;
  height: 28px;
  border-radius: 8px;
  font-size: 12px;
  flex-shrink: 0;
}

.body {
  flex: 1;
  overflow-y: auto;
  padding: 4px 20px 20px;
}

section {
  padding: 14px 0;
  border-bottom: 1px solid var(--line);
}

section:last-child {
  border-bottom: none;
}

h4 {
  margin: 0 0 8px;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--ink-3);
}

.strong {
  margin: 0;
  font-size: 13px;
  font-weight: 600;
  color: var(--ink);
}

.muted {
  margin: 3px 0 0;
  font-size: 12px;
  color: var(--ink-2);
}

.mono {
  font-variant-numeric: tabular-nums;
}

.new-imei {
  color: var(--status-good);
  font-weight: 600;
}

.sale-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
}

.sale-row .muted {
  margin: 0;
}

.chip {
  width: 24px;
  height: 24px;
  flex-shrink: 0;
  border-radius: 6px;
  background: var(--soft);
  color: var(--ink);
  font-size: 10px;
  font-weight: 700;
  display: grid;
  place-items: center;
}

.meter {
  height: 8px;
  border-radius: 999px;
  background: var(--status-good-bg);
  overflow: hidden;
  margin-top: 10px;
}

.meter-fill {
  height: 100%;
  background: var(--status-good);
  border-radius: 999px;
}

.tb-note {
  margin: 10px 0 0;
  font-size: 11.5px;
  color: var(--ink-2);
  background: var(--soft-2);
  border: 1px solid var(--soft);
  border-radius: 8px;
  padding: 8px 10px;
  line-height: 1.5;
}

.timeline {
  list-style: none;
  margin: 0;
  padding: 0;
}

.timeline li {
  position: relative;
  padding: 0 0 14px 22px;
  font-size: 12.5px;
  color: var(--ink-3);
}

.timeline li::before {
  content: '';
  position: absolute;
  left: 0;
  top: 4px;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--line);
}

.timeline li:not(:last-child)::after {
  content: '';
  position: absolute;
  left: 4px;
  top: 16px;
  bottom: 0;
  width: 2px;
  background: var(--line);
}

.timeline li.done {
  color: var(--ink);
  font-weight: 500;
}

.timeline li.done::before {
  background: var(--status-good);
}

.decision {
  font-weight: 600;
}

.timeline.cancelled li:not(.done):not(.cancel) {
  opacity: 0.45;
}

.timeline li.cancel {
  color: var(--status-bad);
  font-weight: 600;
}

.timeline li.cancel::before {
  background: var(--status-bad);
}

footer {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 14px 20px;
  border-top: 1px solid var(--line);
}

.cta {
  border: none;
  border-radius: 8px;
  background: var(--accent);
  color: var(--ink);
  font-family: var(--font);
  font-size: 13px;
  font-weight: 700;
  padding: 12px;
  transition: filter 0.15s;
}

.cta:hover {
  filter: brightness(0.95);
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
</style>
