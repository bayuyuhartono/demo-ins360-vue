<script setup lang="ts">
import { computed } from 'vue'
import { channelInitials, formatRupiah, type Order, type OrderStatus } from '../data/orders'
import { formatDuration } from '../data/packing'
import { t } from '../i18n'

const props = defineProps<{ order: Order | null }>()
const emit = defineEmits<{ (e: 'close'): void; (e: 'action', message: string): void }>()

const statusClass: Record<OrderStatus, string> = {
  Baru: 'info',
  'Siap Kirim': 'warn',
  Dikirim: 'neutral',
  Selesai: 'good',
  Dibatalkan: 'bad',
}

const steps = ['step.created', 'step.paid', 'step.packed', 'step.courier', 'step.done']

const doneSteps: Record<OrderStatus, number> = {
  Baru: 2,
  'Siap Kirim': 3,
  Dikirim: 4,
  Selesai: 5,
  Dibatalkan: 1,
}

const action = computed(() => {
  switch (props.order?.status) {
    case 'Baru':
      return { label: t('od.actProcess'), message: t('od.msgProcessed', { id: props.order.id }) }
    case 'Siap Kirim':
      return { label: t('od.actPrint'), message: t('od.msgPrinted', { id: props.order.id }) }
    case 'Dikirim':
      return { label: t('od.actTrack'), message: t('od.msgTracking', { awb: props.order.awb ?? '' }) }
    default:
      return null
  }
})
</script>

<template>
  <Teleport to="body">
    <Transition name="drawer">
      <div v-if="order" class="overlay" @click.self="emit('close')">
        <aside class="drawer" role="dialog" aria-modal="true" :aria-label="`Detail pesanan ${order.id}`">
          <header>
            <div>
              <p class="id">{{ order.id }}</p>
              <p class="date">{{ order.date }}</p>
            </div>
            <span class="pill" :class="statusClass[order.status]">{{ t('status.' + order.status) }}</span>
            <button class="close" aria-label="Close" @click="emit('close')">✕</button>
          </header>

          <div class="body">
            <section>
              <h4>{{ t('od.channel') }}</h4>
              <div class="channel">
                <span class="chip" aria-hidden="true">{{ channelInitials[order.channel] }}</span>
                <div>
                  <p class="strong">{{ order.channel }}</p>
                  <p class="muted">{{ order.store }}</p>
                </div>
                <span v-if="order.po" class="po">{{ order.po }}</span>
              </div>
            </section>

            <section>
              <h4>{{ t('od.customer') }}</h4>
              <p class="strong">{{ order.customer }}</p>
              <p class="muted">{{ order.phone }}</p>
              <p class="muted">{{ order.address }}</p>
            </section>

            <section class="two-col">
              <div>
                <h4>{{ t('od.shipping') }}</h4>
                <p class="strong">{{ order.courier }}</p>
                <p class="muted">{{ order.awb ? t('od.awb', { awb: order.awb }) : t('od.noAwb') }}</p>
              </div>
              <div>
                <h4>{{ t('od.payment') }}</h4>
                <p class="strong">{{ order.payment }}</p>
                <p class="muted">{{ t('od.paid') }}</p>
              </div>
            </section>

            <section>
              <h4>{{ t('od.products', { n: order.items }) }}</h4>
              <div v-for="p in order.products" :key="p.name" class="product">
                <div>
                  <p class="strong">{{ p.name }}</p>
                  <p class="muted">{{ p.qty }} × {{ formatRupiah(p.price) }}</p>
                  <p v-for="imei in p.imei" :key="imei" class="imei">IMEI {{ imei }}</p>
                </div>
                <p class="line-total">{{ formatRupiah(p.qty * p.price) }}</p>
              </div>
              <div class="total-row">
                <p>{{ t('od.total') }}</p>
                <p class="grand">{{ formatRupiah(order.total) }}</p>
              </div>
            </section>

            <section v-if="order.packing">
              <h4>{{ t('od.packingTitle') }}</h4>
              <div v-if="!order.packing.skipped" class="packing-row" @click="emit('action', t('od.msgPlayback'))">
                <div class="thumb-rec" aria-hidden="true">▶</div>
                <div>
                  <p class="strong">{{ t('pk.recordingSaved') }}</p>
                  <p class="muted">{{ formatDuration(order.packing.durationSec) }} · {{ order.packing.recordedAt }}</p>
                </div>
              </div>
              <div v-else class="packing-row skipped">
                <p class="strong">{{ t('pk.recordingSkipped') }}</p>
                <p class="muted">
                  {{ t('pkreason.' + order.packing.skipReason) }} · {{ order.packing.recordedAt }}
                </p>
              </div>
            </section>

            <section>
              <h4>{{ t('od.history') }}</h4>
              <ol class="timeline" :class="{ cancelled: order.status === 'Dibatalkan' }">
                <li
                  v-for="(step, i) in steps"
                  :key="step"
                  :class="{ done: i < doneSteps[order.status] }"
                >
                  {{ t(step) }}
                </li>
                <li v-if="order.status === 'Dibatalkan'" class="cancel">{{ t('step.cancelled') }}</li>
              </ol>
            </section>
          </div>

          <footer v-if="action">
            <button class="cta" @click="emit('action', action.message)">{{ action.label }}</button>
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
  width: 400px;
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
  margin: 2px 0 0;
  font-size: 12px;
  color: var(--ink-2);
}

.two-col {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.channel {
  display: flex;
  align-items: center;
  gap: 10px;
}

.channel > div {
  flex: 1;
}

.po {
  font-size: 11px;
  font-weight: 600;
  color: var(--ink-2);
  background: var(--soft-2);
  border: 1px solid var(--soft);
  border-radius: 6px;
  padding: 3px 8px;
  white-space: nowrap;
}

.imei {
  margin: 2px 0 0;
  font-size: 11px;
  color: var(--ink-2);
  font-variant-numeric: tabular-nums;
}

.packing-row {
  display: flex;
  align-items: center;
  gap: 12px;
  border-radius: 10px;
  padding: 12px 14px;
  background: var(--status-good-bg);
  cursor: pointer;
}

.packing-row.skipped {
  background: var(--status-warn-bg);
  cursor: default;
}

.packing-row p {
  margin: 0;
}

.thumb-rec {
  width: 36px;
  height: 36px;
  flex-shrink: 0;
  border-radius: 8px;
  background: var(--ink);
  color: #fff;
  font-size: 13px;
  display: grid;
  place-items: center;
}

.chip {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: var(--soft);
  color: var(--ink);
  font-size: 11px;
  font-weight: 700;
  display: grid;
  place-items: center;
}

.channel p {
  margin: 0;
}

.product {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 0;
}

.line-total {
  margin: 0;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--ink);
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.total-row {
  display: flex;
  justify-content: space-between;
  padding-top: 10px;
  border-top: 1px dashed var(--line);
}

.total-row p {
  margin: 0;
  font-size: 13px;
  font-weight: 600;
  color: var(--ink);
}

.grand {
  font-size: 15px !important;
  font-weight: 700 !important;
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
.pill.neutral { color: var(--status-neutral); background: var(--status-neutral-bg); }
.pill.good { color: var(--status-good); background: var(--status-good-bg); }
.pill.bad { color: var(--status-bad); background: var(--status-bad-bg); }
</style>
