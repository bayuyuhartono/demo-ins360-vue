<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue'
import { formatRupiah, type Order, type PackingSkipReason } from '../data/orders'
import { packingSkipReasons, formatDuration } from '../data/packing'
import { t } from '../i18n'

const props = defineProps<{ order: Order }>()
const emit = defineEmits<{ (e: 'back'): void; (e: 'action', message: string): void }>()

type Step = 'verify' | 'record' | 'done'
const step = ref<Step>(props.order.packing ? 'done' : 'verify')

// ---- Step 1: verify items ----
const verified = ref<Set<string>>(new Set())

function toggleVerify(name: string) {
  const next = new Set(verified.value)
  next.has(name) ? next.delete(name) : next.add(name)
  verified.value = next
}

const allVerified = computed(() => verified.value.size === props.order.products.length)

function proceedToRecording() {
  step.value = 'record'
}

// ---- Step 2: recording (simulated) ----
const recording = ref(false)
const elapsed = ref(0)
let timer: ReturnType<typeof setInterval> | undefined
const beats = ref({ contents: false, sealed: false, label: false })
const allBeats = computed(() => beats.value.contents && beats.value.sealed && beats.value.label)

function startRecording() {
  recording.value = true
  elapsed.value = 0
  timer = setInterval(() => (elapsed.value += 1), 1000)
}

function timestampNow(): string {
  const datePart = props.order.date.split(',')[0]
  const timePart = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
  return `${datePart}, ${timePart}`
}

function stopRecording() {
  clearInterval(timer)
  recording.value = false
  props.order.packing = {
    recordedAt: timestampNow(),
    durationSec: elapsed.value,
    verified: true,
    skipped: false,
  }
  emit('action', t('pk.tRecorded', { dur: formatDuration(elapsed.value) }))
  step.value = 'done'
}

onUnmounted(() => clearInterval(timer))

// ---- Skip path ----
const showSkip = ref(false)
const skipReason = ref<PackingSkipReason | ''>('')

function confirmSkip() {
  if (!skipReason.value) return
  props.order.packing = {
    recordedAt: timestampNow(),
    durationSec: 0,
    verified: true,
    skipped: true,
    skipReason: skipReason.value,
  }
  emit('action', t('pk.tSkipped'))
  step.value = 'done'
}

// ---- Step 3: confirm shipped ----
function markShipped() {
  props.order.status = 'Dikirim'
  emit('action', t('pk.tShipped', { id: props.order.id }))
}

</script>

<template>
  <div class="station">
    <div class="card head">
      <button class="ghost" @click="emit('back')">{{ t('sp.back') }}</button>
      <div class="head-info">
        <h3>{{ t('pk.title') }} — {{ order.id }}</h3>
        <p class="sub">{{ order.customer }} · {{ order.courier }}</p>
      </div>
      <span class="pill" :class="order.status === 'Dikirim' ? 'good' : 'warn'">
        {{ t('status.' + order.status) }}
      </span>
    </div>

    <div class="grid">
      <div class="card side">
        <h4>{{ t('od.customer') }}</h4>
        <p class="strong">{{ order.customer }}</p>
        <p class="muted">{{ order.address }}</p>

        <h4 class="mt">{{ t('od.shipping') }}</h4>
        <p class="strong">{{ order.courier }}</p>
        <p class="muted">{{ order.awb ? t('od.awb', { awb: order.awb }) : t('od.noAwb') }}</p>

        <h4 class="mt">{{ t('od.products', { n: order.items }) }}</h4>
        <div v-for="p in order.products" :key="p.name" class="item-line">
          <p class="strong">{{ p.name }}</p>
          <p class="muted">{{ p.qty }} × {{ formatRupiah(p.price) }}</p>
          <p v-for="imei in p.imei" :key="imei" class="imei">IMEI {{ imei }}</p>
        </div>
      </div>

      <div class="card main">
        <!-- Step: verify -->
        <template v-if="step === 'verify'">
          <p class="step-label">{{ t('pk.stepVerify') }}</p>
          <p class="hint-top">{{ t('pk.verifySub') }}</p>

          <label v-for="p in order.products" :key="p.name" class="check-row">
            <input
              type="checkbox"
              :checked="verified.has(p.name)"
              @change="toggleVerify(p.name)"
            />
            {{ p.name }} <span class="qty-badge">×{{ p.qty }}</span>
          </label>

          <div class="actions">
            <p v-if="!allVerified" class="hint">{{ t('pk.verifyAllHint') }}</p>
            <button class="cta" :disabled="!allVerified" @click="proceedToRecording">
              {{ t('pk.proceedRecord') }}
            </button>
          </div>
        </template>

        <!-- Step: record / skip -->
        <template v-else-if="step === 'record'">
          <template v-if="!showSkip">
            <p class="step-label">{{ t('pk.stepRecord') }}</p>

            <template v-if="!recording">
              <p class="hint-top">{{ t('pk.recordSub') }}</p>
              <div class="actions">
                <button class="cta" @click="startRecording">{{ t('pk.startRecording') }}</button>
                <button class="ghost full" @click="showSkip = true">{{ t('pk.skipRecording') }}</button>
              </div>
            </template>

            <template v-else>
              <div class="rec-badge">
                <span class="dot" aria-hidden="true"></span>
                REC {{ formatDuration(elapsed) }}
              </div>
              <p class="rec-overlay">{{ order.id }} · {{ order.awb ?? order.courier }}</p>

              <label class="check-row">
                <input v-model="beats.contents" type="checkbox" />{{ t('pk.beatContents') }}
              </label>
              <label class="check-row">
                <input v-model="beats.sealed" type="checkbox" />{{ t('pk.beatSealed') }}
              </label>
              <label class="check-row">
                <input v-model="beats.label" type="checkbox" />{{ t('pk.beatLabel') }}
              </label>

              <div class="actions">
                <p v-if="!allBeats" class="hint">{{ t('pk.beatsHint') }}</p>
                <button class="cta" :disabled="!allBeats" @click="stopRecording">
                  {{ t('pk.stopRecording') }}
                </button>
              </div>
            </template>
          </template>

          <template v-else>
            <p class="step-label">{{ t('pk.skipReasonTitle') }}</p>
            <select v-model="skipReason" class="select">
              <option value="" disabled>{{ t('pk.chooseReason') }}</option>
              <option v-for="r in packingSkipReasons" :key="r" :value="r">{{ t('pkreason.' + r) }}</option>
            </select>
            <div class="actions">
              <button class="cta" :disabled="!skipReason" @click="confirmSkip">
                {{ t('pk.confirmSkip') }}
              </button>
              <button class="ghost full" @click="showSkip = false">{{ t('common.cancel') }}</button>
            </div>
          </template>
        </template>

        <!-- Step: done -->
        <template v-else>
          <template v-if="order.status !== 'Dikirim'">
            <p class="step-label">{{ t('pk.stepSummary') }}</p>

            <div v-if="order.packing && !order.packing.skipped" class="result found">
              <div class="thumb-rec" aria-hidden="true">▶</div>
              <div>
                <p class="strong">{{ t('pk.recordingSaved') }}</p>
                <p class="muted">{{ formatDuration(order.packing.durationSec) }} · {{ order.packing.recordedAt }}</p>
              </div>
            </div>
            <div v-else-if="order.packing" class="result skipped">
              <p class="strong">{{ t('pk.recordingSkipped') }}</p>
              <p class="muted">
                {{ t('pkreason.' + order.packing.skipReason) }} · {{ order.packing.recordedAt }}
              </p>
            </div>

            <div class="actions">
              <button class="cta" @click="markShipped">{{ t('pk.markShipped') }}</button>
            </div>
          </template>

          <div v-else class="complete">
            <p class="complete-icon" aria-hidden="true">✓</p>
            <h3>{{ t('pk.doneTitle') }}</h3>
            <p class="complete-sub">{{ t('pk.doneSub', { id: order.id }) }}</p>
            <button class="cta" @click="emit('back')">{{ t('pk.backToQueue') }}</button>
          </div>
        </template>
      </div>
    </div>
  </div>
</template>

<style scoped>
.station {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.head {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 16px;
}

.head-info {
  flex: 1;
  min-width: 0;
}

h3 {
  font-size: 15px;
  font-weight: 600;
}

.sub {
  margin: 2px 0 0;
  font-size: 12px;
  color: var(--ink-3);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.ghost {
  border: 1px solid var(--line);
  background: var(--card);
  color: var(--ink-2);
  font-family: var(--font);
  font-size: 12.5px;
  font-weight: 600;
  border-radius: 10px;
  padding: 10px 14px;
  flex-shrink: 0;
}

.ghost:hover {
  background: var(--bg);
}

.ghost.full {
  width: 100%;
}

.grid {
  display: grid;
  grid-template-columns: minmax(240px, 300px) minmax(0, 1fr);
  gap: 16px;
  align-items: start;
}

@media (max-width: 980px) {
  .grid {
    grid-template-columns: 1fr;
  }
}

.side {
  padding: 18px 20px;
}

.main {
  padding: 20px 24px;
}

h4 {
  margin: 0 0 8px;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--ink-3);
}

h4.mt {
  margin-top: 16px;
  padding-top: 12px;
  border-top: 1px solid var(--line);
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

.item-line {
  padding: 8px 0;
  border-bottom: 1px dashed var(--line);
}

.item-line:last-child {
  border-bottom: none;
}

.imei {
  margin: 2px 0 0;
  font-size: 11px;
  color: var(--ink-2);
  font-variant-numeric: tabular-nums;
}

.step-label {
  margin: 0 0 4px;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--chart);
}

.hint-top {
  margin: 0 0 16px;
  font-size: 12.5px;
  color: var(--ink-2);
  line-height: 1.5;
}

.check-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12.5px;
  color: var(--ink);
  padding: 7px 0;
  cursor: pointer;
}

.check-row input {
  width: 15px;
  height: 15px;
  accent-color: var(--chart);
  flex-shrink: 0;
}

.qty-badge {
  color: var(--ink-3);
  font-variant-numeric: tabular-nums;
}

.select {
  width: 100%;
  font-family: var(--font);
  font-size: 12.5px;
  color: var(--ink);
  border: 1px solid var(--line);
  border-radius: 8px;
  padding: 9px 12px;
  background: var(--card);
  box-sizing: border-box;
}

.select:focus {
  outline: 2px solid var(--soft);
  border-color: var(--chart);
}

.actions {
  margin-top: 18px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  align-items: flex-start;
}

.actions > .cta,
.actions > .ghost.full {
  align-self: stretch;
}

.hint {
  margin: 0;
  font-size: 12px;
  color: var(--ink-3);
}

.cta {
  border: none;
  border-radius: 10px;
  background: var(--accent);
  color: var(--ink);
  font-family: var(--font);
  font-size: 13px;
  font-weight: 700;
  padding: 12px 20px;
  transition: filter 0.15s;
}

.cta:hover {
  filter: brightness(0.95);
}

.cta:disabled {
  opacity: 0.45;
  cursor: default;
  filter: none;
}

.rec-badge {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: var(--status-bad-bg);
  color: var(--status-bad);
  font-weight: 700;
  font-size: 13px;
  font-variant-numeric: tabular-nums;
  border-radius: 999px;
  padding: 6px 14px;
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--status-bad);
  animation: pulse 1.2s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.35; }
}

.rec-overlay {
  margin: 10px 0 16px;
  font-size: 11.5px;
  color: var(--ink-2);
  background: var(--bg);
  border-radius: 6px;
  padding: 6px 10px;
  display: inline-block;
  font-variant-numeric: tabular-nums;
}

.result {
  display: flex;
  align-items: center;
  gap: 12px;
  border-radius: 10px;
  padding: 14px 16px;
}

.result.found {
  background: var(--status-good-bg);
}

.result.skipped {
  background: var(--status-warn-bg);
}

.result p {
  margin: 0;
}

.thumb-rec {
  width: 40px;
  height: 40px;
  flex-shrink: 0;
  border-radius: 8px;
  background: var(--ink);
  color: #fff;
  font-size: 14px;
  display: grid;
  place-items: center;
}

.complete {
  text-align: center;
  padding: 24px 0 8px;
}

.complete-icon {
  margin: 0 auto 10px;
  width: 52px;
  height: 52px;
  border-radius: 50%;
  background: var(--status-good-bg);
  color: var(--status-good);
  font-size: 26px;
  font-weight: 700;
  display: grid;
  place-items: center;
}

.complete-sub {
  margin: 6px 0 4px;
  font-size: 13px;
  color: var(--ink-2);
}

.complete .cta {
  margin-top: 18px;
}

.pill {
  display: inline-block;
  font-size: 11px;
  font-weight: 600;
  border-radius: 999px;
  padding: 3px 10px;
  white-space: nowrap;
  flex-shrink: 0;
}

.pill.warn { color: var(--status-warn); background: var(--status-warn-bg); }
.pill.good { color: var(--status-good); background: var(--status-good-bg); }
</style>
