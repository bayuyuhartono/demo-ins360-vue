<script setup lang="ts">
import { computed, ref } from 'vue'
import { lineTotals, type DeliveryOrder, type DOLine, type DOStatus } from '../data/penerimaan'
import { t } from '../i18n'

const props = defineProps<{ order: DeliveryOrder }>()
const emit = defineEmits<{ (e: 'back'): void }>()

const statusClass: Record<DOStatus, string> = {
  'Menunggu QC': 'info',
  'QC Berjalan': 'warn',
  Selesai: 'good',
}

const rejectReasons = [
  'reason.sealBroken',
  'reason.wontTurnOn',
  'reason.scratchedLens',
  'reason.incomplete',
]

interface ScanEntry {
  imei: string
  product: string
  ok: boolean
  /** i18n key so the log stays translated after a locale switch. */
  reason?: string
  time: string
}

const log = ref<ScanEntry[]>([])
const flash = ref<ScanEntry | null>(null)
const scanInput = ref('')
const stickerNote = ref('')
/** Unit scanned and registered, waiting for the operator's pass/reject decision. */
const pending = ref<{ imei: string; line: DOLine } | null>(null)
const choosingReason = ref(false)
let imeiCounter = 356901224421000
let scanCount = 0
let stickerTimer: ReturnType<typeof setTimeout> | undefined

const activeIndex = ref(props.order.lines.findIndex((l) => l.scanned < l.expected))

const activeLine = computed(() =>
  activeIndex.value >= 0 ? props.order.lines[activeIndex.value] : null,
)

const totals = computed(() => lineTotals(props.order))
const done = computed(() => props.order.lines.every((l) => l.scanned >= l.expected))

function selectLine(i: number) {
  if (props.order.lines[i].scanned < props.order.lines[i].expected) activeIndex.value = i
}

/** Scan registers the unit's IMEI; the pass/reject decision belongs to the operator. */
function scan() {
  const line = activeLine.value
  if (!line || pending.value || line.scanned >= line.expected) return

  scanCount++
  imeiCounter += 7 + (scanCount % 13)
  pending.value = { imei: String(imeiCounter), line }
  choosingReason.value = false
  flash.value = null
  scanInput.value = ''

  if (props.order.status === 'Menunggu QC') props.order.status = 'QC Berjalan'
}

function finalize(ok: boolean, reason?: string) {
  const p = pending.value
  if (!p) return

  p.line.scanned++
  if (ok) {
    p.line.passed++
    if (p.line.imeiSample.length < 2) p.line.imeiSample.push(p.imei)
  } else {
    p.line.rejected++
  }

  const entry: ScanEntry = {
    imei: p.imei,
    product: p.line.product,
    ok,
    reason,
    time: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
  }
  log.value.unshift(entry)
  if (log.value.length > 30) log.value.pop()
  flash.value = entry
  pending.value = null
  choosingReason.value = false

  if (p.line.scanned >= p.line.expected) {
    activeIndex.value = props.order.lines.findIndex((l) => l.scanned < l.expected)
  }
  if (done.value) props.order.status = 'Selesai'
}

function pass() {
  finalize(true)
}

function rejectWith(reason: string) {
  finalize(false, reason)
}

/** Enter mirrors the scan-gun cadence: decides Lolos on a pending unit, otherwise scans the next. */
function onEnter() {
  if (pending.value && !choosingReason.value) {
    pass()
  } else if (!pending.value) {
    scan()
  }
}

/** Demo helper: scans and passes 10 units so long lines fill quickly. */
function scanBatch() {
  if (pending.value) pass()
  for (let i = 0; i < 10; i++) {
    scan()
    if (pending.value) pass()
  }
}

function printSticker() {
  props.order.boxStickers++
  stickerNote.value = t('qc.stickerNote', { n: props.order.boxStickers })
  clearTimeout(stickerTimer)
  stickerTimer = setTimeout(() => (stickerNote.value = ''), 2600)
}
</script>

<template>
  <div class="station">
    <div class="card head">
      <button class="ghost" @click="emit('back')">{{ t('qc.back') }}</button>
      <div class="head-info">
        <h3>{{ t('qc.title') }}</h3>
        <p class="sub">{{ order.id }} · {{ order.doNumber }} · Container {{ order.container }}</p>
      </div>
      <span class="pill" :class="statusClass[order.status]">{{ t('dostatus.' + order.status) }}</span>
    </div>

    <div class="grid">
      <!-- Product lines -->
      <div class="card lines">
        <h4>{{ t('qc.contents') }}</h4>
        <button
          v-for="(l, i) in order.lines"
          :key="l.sku"
          class="line"
          :class="{ on: i === activeIndex, full: l.scanned >= l.expected }"
          @click="selectLine(i)"
        >
          <div class="line-top">
            <p class="l-name">{{ l.product }}</p>
            <p class="l-count">{{ l.scanned }}/{{ l.expected }}</p>
          </div>
          <div class="track">
            <div class="bar" :style="{ width: (l.scanned / l.expected) * 100 + '%' }"></div>
          </div>
          <p class="l-sub">
            <span class="ok">{{ t('dod.passed', { n: l.passed }) }}</span>
            <span v-if="l.rejected" class="bad"> · {{ t('dod.rejectedN', { n: l.rejected }) }}</span>
            <span v-if="l.scanned >= l.expected" class="done-mark"> · {{ t('qc.lineDone') }}</span>
          </p>
        </button>

        <div class="sticker">
          <p>{{ t('dod.stickers', { n: order.boxStickers }) }}</p>
          <button class="ghost small" @click="printSticker">{{ t('qc.printSticker') }}</button>
        </div>
        <p v-if="stickerNote" class="sticker-note">{{ stickerNote }}</p>
      </div>

      <!-- Scan area -->
      <div class="card scan-area">
        <template v-if="!done">
          <p class="scanning-label">{{ t('qc.scanning') }}</p>
          <h3 class="scanning-product">{{ activeLine?.product }}</h3>
          <p class="scanning-sku">{{ activeLine?.sku }}</p>

          <div class="scan-row">
            <input v-model="scanInput" :placeholder="t('qc.placeholder')" @keyup.enter="onEnter" />
            <button class="cta" :disabled="!!pending" @click="scan">{{ t('qc.scanUnit') }}</button>
            <button class="ghost" @click="scanBatch">{{ t('qc.scanBatch') }}</button>
          </div>

          <div v-if="pending" class="flash decide">
            <p class="flash-title">{{ t('qc.pendingTitle') }}</p>
            <p class="flash-imei">IMEI {{ pending.imei }}</p>

            <template v-if="!choosingReason">
              <div class="decide-row">
                <button class="pass-btn" @click="pass">{{ t('qc.pass') }}</button>
                <button class="reject-btn" @click="choosingReason = true">{{ t('qc.reject') }}</button>
              </div>
              <p class="flash-sub">{{ t('qc.enterHint') }}</p>
            </template>

            <template v-else>
              <p class="flash-sub reason-label">{{ t('qc.reasonLabel') }}</p>
              <div class="reason-row">
                <button v-for="r in rejectReasons" :key="r" class="reason-btn" @click="rejectWith(r)">
                  {{ t(r) }}
                </button>
                <button class="ghost small" @click="choosingReason = false">{{ t('common.cancel') }}</button>
              </div>
            </template>
          </div>

          <Transition v-else name="flash" mode="out-in">
            <div v-if="flash" :key="flash.imei" class="flash" :class="flash.ok ? 'pass' : 'fail'">
              <p class="flash-title">{{ flash.ok ? t('qc.passFlash') : t('qc.rejectFlash') }}</p>
              <p class="flash-imei">IMEI {{ flash.imei }}</p>
              <p class="flash-sub">
                {{ flash.ok
                  ? t('qc.passSub')
                  : t('qc.rejectSub', { reason: t(flash.reason ?? '') }) }}
              </p>
            </div>
            <div v-else class="flash idle">
              <p class="flash-title">{{ t('qc.idle') }}</p>
              <p class="flash-sub">{{ t('qc.idleSub') }}</p>
            </div>
          </Transition>
        </template>

        <div v-else class="complete">
          <p class="complete-icon" aria-hidden="true">✓</p>
          <h3>{{ t('qc.done') }}</h3>
          <p class="complete-sub">
            {{ t('qc.doneSub', { p: totals.passed, r: totals.rejected }) }}
          </p>
          <button class="cta" @click="emit('back')">{{ t('qc.backToList') }}</button>
        </div>

        <div class="log">
          <h4>{{ t('qc.history') }}</h4>
          <p v-if="log.length === 0" class="log-empty">{{ t('qc.histEmpty') }}</p>
          <div v-for="entry in log" :key="entry.imei" class="log-row">
            <span class="mark" :class="entry.ok ? 'ok-bg' : 'bad-bg'">{{ entry.ok ? '✓' : '✗' }}</span>
            <p class="log-imei">{{ entry.imei }}</p>
            <p class="log-product">{{ entry.product }}</p>
            <p class="log-note">{{ entry.ok ? t('qc.passNote') : t(entry.reason ?? '') }}</p>
            <p class="log-time">{{ entry.time }}</p>
          </div>
        </div>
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
}

h3 {
  font-size: 15px;
  font-weight: 600;
}

h4 {
  margin: 0 0 10px;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--ink-3);
}

.sub {
  margin: 2px 0 0;
  font-size: 12px;
  color: var(--ink-3);
}

.grid {
  display: grid;
  grid-template-columns: minmax(280px, 1fr) minmax(0, 2fr);
  gap: 16px;
  align-items: start;
}

@media (max-width: 1180px) {
  .grid {
    grid-template-columns: 1fr;
  }
}

/* Lines panel */
.lines {
  padding: 18px 20px;
}

.line {
  display: block;
  width: 100%;
  text-align: left;
  border: 1px solid var(--line);
  border-radius: 10px;
  background: var(--card);
  padding: 10px 12px;
  margin-bottom: 8px;
  font-family: var(--font);
  transition: border-color 0.15s, background 0.15s;
}

.line.on {
  border-color: var(--chart);
  background: var(--soft-2);
}

.line.full {
  opacity: 0.75;
  cursor: default;
}

.line-top {
  display: flex;
  justify-content: space-between;
  gap: 8px;
}

.l-name {
  margin: 0;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--ink);
}

.l-count {
  margin: 0;
  font-size: 12px;
  font-weight: 700;
  color: var(--ink);
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.track {
  height: 6px;
  background: var(--bg);
  border-radius: 999px;
  overflow: hidden;
  margin: 7px 0 5px;
}

.bar {
  height: 100%;
  background: var(--chart);
  border-radius: 999px;
  transition: width 0.2s;
}

.l-sub {
  margin: 0;
  font-size: 11px;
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

.done-mark {
  color: var(--status-good);
  font-weight: 600;
}

.sticker {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px dashed var(--line);
}

.sticker p {
  margin: 0;
  font-size: 12px;
  color: var(--ink-2);
}

.sticker-note {
  margin: 8px 0 0;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--status-good);
}

/* Scan area */
.scan-area {
  padding: 20px;
}

.scanning-label {
  margin: 0;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--ink-3);
}

.scanning-product {
  font-size: 19px;
  font-weight: 700;
  margin-top: 2px;
}

.scanning-sku {
  margin: 2px 0 14px;
  font-size: 12px;
  color: var(--ink-3);
}

.scan-row {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.scan-row input {
  flex: 1;
  min-width: 220px;
  font-family: var(--font);
  font-size: 13px;
  color: var(--ink);
  border: 2px solid var(--chart);
  border-radius: 10px;
  padding: 12px 14px;
  background: var(--card);
}

.scan-row input:focus {
  outline: 3px solid var(--soft);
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

.ghost {
  border: 1px solid var(--line);
  background: var(--card);
  color: var(--ink-2);
  font-family: var(--font);
  font-size: 12.5px;
  font-weight: 600;
  border-radius: 10px;
  padding: 10px 14px;
}

.ghost:hover {
  background: var(--bg);
}

.ghost.small {
  padding: 7px 12px;
  font-size: 11.5px;
}

/* Flash result */
.flash {
  margin-top: 14px;
  border-radius: 12px;
  padding: 16px 18px;
}

.flash.pass {
  background: var(--status-good-bg);
}

.flash.fail {
  background: var(--status-bad-bg);
}

.flash.idle {
  background: var(--bg);
}

.flash.decide {
  background: var(--soft-2);
  border: 1px solid var(--soft);
}

.flash.decide .flash-title {
  color: var(--ink);
}

.decide-row {
  display: flex;
  gap: 10px;
  margin-top: 12px;
  flex-wrap: wrap;
}

.pass-btn {
  border: none;
  border-radius: 10px;
  background: var(--status-good);
  color: #fff;
  font-family: var(--font);
  font-size: 14px;
  font-weight: 700;
  padding: 12px 28px;
  transition: filter 0.15s;
}

.pass-btn:hover {
  filter: brightness(1.08);
}

.reject-btn {
  border: 1.5px solid var(--status-bad);
  border-radius: 10px;
  background: var(--card);
  color: var(--status-bad);
  font-family: var(--font);
  font-size: 13px;
  font-weight: 600;
  padding: 12px 18px;
  transition: background 0.15s;
}

.reject-btn:hover {
  background: var(--status-bad-bg);
}

.reason-label {
  margin-top: 10px !important;
  font-weight: 600;
}

.reason-row {
  display: flex;
  gap: 8px;
  margin-top: 8px;
  flex-wrap: wrap;
}

.reason-btn {
  border: 1px solid var(--status-bad);
  border-radius: 8px;
  background: var(--status-bad-bg);
  color: var(--status-bad);
  font-family: var(--font);
  font-size: 12px;
  font-weight: 600;
  padding: 8px 12px;
  transition: filter 0.15s;
}

.reason-btn:hover {
  filter: brightness(0.97);
}

.flash-title {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
}

.flash.pass .flash-title {
  color: var(--status-good);
}

.flash.fail .flash-title {
  color: var(--status-bad);
}

.flash.idle .flash-title {
  color: var(--ink-2);
}

.flash-imei {
  margin: 4px 0 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--ink);
  font-variant-numeric: tabular-nums;
}

.flash-sub {
  margin: 2px 0 0;
  font-size: 12px;
  color: var(--ink-2);
}

.flash-enter-active {
  transition: opacity 0.15s, transform 0.15s;
}

.flash-enter-from {
  opacity: 0;
  transform: translateY(4px);
}

/* Completion */
.complete {
  text-align: center;
  padding: 18px 0 8px;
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

.complete h3 {
  font-size: 18px;
}

.complete-sub {
  margin: 6px 0 16px;
  font-size: 13px;
  color: var(--ink-2);
}

/* Log */
.log {
  margin-top: 18px;
  padding-top: 14px;
  border-top: 1px solid var(--line);
}

.log-empty {
  margin: 0;
  font-size: 12px;
  color: var(--ink-3);
}

.log-row {
  display: grid;
  grid-template-columns: 22px 140px 1fr auto auto;
  align-items: center;
  gap: 10px;
  padding: 6px 0;
  border-bottom: 1px solid var(--line);
}

.log-row:last-child {
  border-bottom: none;
}

.log-row p {
  margin: 0;
}

.mark {
  width: 18px;
  height: 18px;
  border-radius: 50%;
  font-size: 10px;
  font-weight: 700;
  display: grid;
  place-items: center;
}

.mark.ok-bg {
  background: var(--status-good-bg);
  color: var(--status-good);
}

.mark.bad-bg {
  background: var(--status-bad-bg);
  color: var(--status-bad);
}

.log-imei {
  font-size: 12px;
  font-weight: 600;
  color: var(--ink);
  font-variant-numeric: tabular-nums;
}

.log-product {
  font-size: 11.5px;
  color: var(--ink-2);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.log-note {
  font-size: 11px;
  color: var(--ink-2);
  white-space: nowrap;
}

.log-time {
  font-size: 11px;
  color: var(--ink-3);
  font-variant-numeric: tabular-nums;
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
</style>
