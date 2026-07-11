<script setup lang="ts">
import { computed } from 'vue'
import { lineTotals, type DeliveryOrder, type DOStatus } from '../data/penerimaan'
import { t } from '../i18n'

const props = defineProps<{ order: DeliveryOrder | null }>()
const emit = defineEmits<{
  (e: 'close'): void
  (e: 'action', message: string): void
  (e: 'scan'): void
}>()

const statusClass: Record<DOStatus, string> = {
  'Menunggu QC': 'info',
  'QC Berjalan': 'warn',
  Selesai: 'good',
}

const totals = computed(() => (props.order ? lineTotals(props.order) : null))

const action = computed(() => {
  switch (props.order?.status) {
    case 'Menunggu QC':
      return { label: t('dod.actStart'), scan: true, message: '' }
    case 'QC Berjalan':
      return { label: t('dod.actContinue'), scan: true, message: '' }
    case 'Selesai':
      return { label: t('dod.actPrint'), scan: false, message: t('dod.msgPrinted', { id: props.order.id }) }
    default:
      return null
  }
})
</script>

<template>
  <Teleport to="body">
    <Transition name="drawer">
      <div v-if="order" class="overlay" @click.self="emit('close')">
        <aside class="drawer" role="dialog" aria-modal="true" :aria-label="`Detail penerimaan ${order.id}`">
          <header>
            <div>
              <p class="id">{{ order.id }}</p>
              <p class="date">{{ order.doNumber }} · {{ order.arrival }}</p>
            </div>
            <span class="pill" :class="statusClass[order.status]">{{ t('dostatus.' + order.status) }}</span>
            <button class="close" aria-label="Close" @click="emit('close')">✕</button>
          </header>

          <div class="body">
            <section class="two-col">
              <div>
                <h4>{{ t('dod.importer') }}</h4>
                <p class="strong">{{ order.supplier }}</p>
                <p class="muted">Container {{ order.container }}</p>
              </div>
              <div>
                <h4>{{ t('dod.doInput') }}</h4>
                <span class="pill" :class="order.capture === 'OCR' ? 'neutral' : 'muted-pill'">
                  {{ order.capture === 'OCR' ? t('dod.ocr') : t('dod.manual') }}
                </span>
                <p class="muted sticker">{{ t('dod.stickers', { n: order.boxStickers }) }}</p>
              </div>
            </section>

            <section>
              <h4>{{ t('dod.qcResults') }}</h4>
              <div v-for="l in order.lines" :key="l.sku" class="line">
                <div class="line-head">
                  <div>
                    <p class="strong">{{ l.product }}</p>
                    <p class="muted">{{ l.sku }}</p>
                  </div>
                  <p class="line-count" :class="{ short: l.scanned < l.expected && order.status === 'Selesai' }">
                    {{ l.scanned }}/{{ l.expected }}
                  </p>
                </div>
                <div class="qc-bar" role="img" :aria-label="`${l.passed}/${l.expected}`">
                  <div class="seg pass" :style="{ width: (l.passed / l.expected) * 100 + '%' }"></div>
                  <div class="seg fail" :style="{ width: (l.rejected / l.expected) * 100 + '%' }"></div>
                </div>
                <p class="qc-note">
                  <span class="ok">{{ t('dod.passed', { n: l.passed }) }}</span>
                  <span v-if="l.rejected" class="bad"> · {{ t('dod.rejectedN', { n: l.rejected }) }}</span>
                  <span v-if="l.scanned < l.expected" class="pending"> · {{ t('dod.notScanned', { n: l.expected - l.scanned }) }}</span>
                </p>
                <p v-if="l.imeiSample.length" class="imei">
                  {{ t('dod.imeiReg') }}{{ l.imeiSample.join(', ') }}<span v-if="l.passed > l.imeiSample.length">{{ t('dod.more', { n: l.passed - l.imeiSample.length }) }}</span>
                </p>
              </div>

              <div v-if="totals" class="total-row">
                <p>{{ t('dod.totalUnits') }}</p>
                <p class="grand">
                  <span class="ok">{{ t('dod.passed', { n: totals.passed }) }}</span>
                  <span class="bad" v-if="totals.rejected"> · {{ t('dod.rejectedN', { n: totals.rejected }) }}</span>
                  · {{ t('dod.onDo', { n: totals.expected }) }}
                </p>
              </div>
              <p v-if="totals && totals.rejected > 0" class="reject-note">
                {{ t('dod.rejectNote', { wh: 'Gudang Shenlong Reject' }) }}
              </p>
            </section>
          </div>

          <footer v-if="action">
            <button
              class="cta"
              @click="action.scan ? emit('scan') : emit('action', action.message)"
            >
              {{ action.label }}
            </button>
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
  width: 420px;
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
  gap: 10px;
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

.two-col {
  display: grid;
  grid-template-columns: 1.3fr 1fr;
  gap: 12px;
}

.strong {
  margin: 0;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--ink);
}

.muted {
  margin: 2px 0 0;
  font-size: 11.5px;
  color: var(--ink-2);
}

.sticker {
  margin-top: 6px;
}

.line {
  padding: 10px 0;
  border-bottom: 1px dashed var(--line);
}

.line:last-of-type {
  border-bottom: none;
}

.line-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}

.line-count {
  margin: 0;
  font-size: 12.5px;
  font-weight: 700;
  color: var(--ink);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.line-count.short {
  color: var(--status-warn);
}

.qc-bar {
  display: flex;
  gap: 2px;
  height: 8px;
  margin-top: 8px;
  border-radius: 999px;
  background: var(--bg);
  overflow: hidden;
}

.seg.pass {
  background: var(--status-good);
}

.seg.fail {
  background: var(--status-bad);
}

.qc-note {
  margin: 6px 0 0;
  font-size: 11.5px;
  color: var(--ink-2);
}

.ok {
  color: var(--status-good);
  font-weight: 600;
}

.bad {
  color: var(--status-bad);
  font-weight: 600;
}

.pending {
  color: var(--status-warn);
  font-weight: 600;
}

.imei {
  margin: 4px 0 0;
  font-size: 11px;
  color: var(--ink-2);
  font-variant-numeric: tabular-nums;
  line-height: 1.5;
}

.total-row {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  padding-top: 12px;
}

.total-row p {
  margin: 0;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--ink);
}

.reject-note {
  margin: 8px 0 0;
  font-size: 11.5px;
  color: var(--ink-2);
  background: var(--status-bad-bg);
  border-radius: 8px;
  padding: 8px 10px;
  line-height: 1.5;
}

.reject-note strong {
  color: var(--status-bad);
}

footer {
  padding: 14px 20px;
  border-top: 1px solid var(--line);
}

.cta {
  width: 100%;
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
.pill.good { color: var(--status-good); background: var(--status-good-bg); }
.pill.neutral { color: var(--status-neutral); background: var(--status-neutral-bg); }
.pill.muted-pill { color: var(--ink-3); background: var(--bg); }
</style>
