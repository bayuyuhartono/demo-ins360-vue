<script setup lang="ts">
import { computed, ref } from 'vue'
import { channelInitials } from '../data/orders'
import {
  checkWarranty,
  formatDemoDate,
  intakeChecklist,
  nextReplacementImei,
  emptyRepair,
  partsAvailableFor,
  WARRANTY_DAYS,
  type Claim,
  type ClaimStatus,
  type PhysicalCondition,
  type DefectCode,
  type RejectReason,
  type HandoverMethod,
} from '../data/claims'
import { t } from '../i18n'

const props = defineProps<{ claim: Claim }>()
const emit = defineEmits<{ (e: 'back'): void; (e: 'action', message: string): void }>()

// Lazily attach the repair sub-object if a Repair decision was made before this component existed.
if (props.claim.outcome === 'Repair' && !props.claim.repair) {
  props.claim.repair = emptyRepair()
}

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

const warranty = computed(() => checkWarranty(props.claim.imei))

const doneCount = computed(() => {
  if (props.claim.status === 'Ditolak') return 3
  return stages.indexOf(props.claim.status) + 1
})

// ---- Intake ----
const completeness = ref<string[]>(props.claim.intake?.completeness ?? [])
const condition = ref<PhysicalCondition | null>(props.claim.intake?.condition ?? null)
const intakeNotes = ref(props.claim.intake?.notes ?? '')

function toggleItem(item: string) {
  const i = completeness.value.indexOf(item)
  if (i >= 0) completeness.value.splice(i, 1)
  else completeness.value.push(item)
}

function confirmIntake() {
  if (!condition.value) return
  props.claim.intake = { completeness: [...completeness.value], condition: condition.value, notes: intakeNotes.value }
  props.claim.status = 'Unit Diterima'
  emit('action', t('sp.tIntake'))
}

function startDiagnosis() {
  props.claim.status = 'Diagnosa'
  emit('action', t('sp.tDiagStart'))
}

// ---- Diagnosis ----
const defectCode = ref<DefectCode | ''>(props.claim.diagnosis?.defectCode ?? '')
const diagNotes = ref(props.claim.diagnosis?.notes ?? '')
const defectCodes: DefectCode[] = ['Baterai', 'Layar', 'Lensa', 'Firmware', 'Body', 'Lainnya']

function saveDiagnosis() {
  props.claim.diagnosis = { defectCode: defectCode.value || null, notes: diagNotes.value }
}

function approveNew() {
  if (!defectCode.value) return
  saveDiagnosis()
  props.claim.outcome = 'Tukar Baru'
  props.claim.newImei = nextReplacementImei()
  props.claim.oldUnitRouted = false
  props.claim.status = 'Diproses'
  emit('action', t('ca.tNew', { imei: props.claim.newImei }))
}

function approveRepair() {
  if (!defectCode.value) return
  saveDiagnosis()
  props.claim.outcome = 'Repair'
  props.claim.repair = emptyRepair()
  props.claim.status = 'Diproses'
  emit('action', t('ca.tRepair'))
}

function rejectClaim() {
  if (!defectCode.value) return
  saveDiagnosis()
  props.claim.status = 'Ditolak'
  emit('action', t('ca.tReject'))
}

// ---- Processing — Tukar Baru ----
function confirmRouting() {
  props.claim.oldUnitRouted = true
  emit('action', t('sp.tRouted'))
}

function proceedFromReplace() {
  props.claim.status = 'Dikirim'
  emit('action', t('sp.tShipReady'))
}

// ---- Processing — Repair ----
function checkParts() {
  const r = props.claim.repair!
  r.partsChecked = true
  r.partsAvailable = partsAvailableFor(props.claim)
  emit('action', r.partsAvailable ? t('sp.tPartsAvail') : t('sp.tPartsUnavail'))
}

function orderParts() {
  props.claim.repair!.partsOrdered = true
  emit('action', t('sp.tPartsOrdered'))
}

function markPartsArrived() {
  props.claim.repair!.partsArrived = true
  emit('action', t('sp.tPartsArrived'))
}

function startRepair() {
  props.claim.repair!.repairStarted = true
  emit('action', t('sp.tRepairStarted'))
}

function finishRepair() {
  props.claim.repair!.repairDone = true
  emit('action', t('sp.tRepairDone'))
}

const qcAllPassed = computed(() => {
  const qc = props.claim.repair?.qcChecks
  return !!qc && qc.scan && qc.power && qc.buttons && qc.battery && qc.connectivity
})

const qcConfirmed = ref(false)

function finishQc() {
  qcConfirmed.value = true
  emit('action', t('sp.tQcDone'))
}

function proceedFromRepair() {
  props.claim.status = 'Dikirim'
  emit('action', t('sp.tShipReady'))
}

// ---- Rejected ----
const rejectReasonSel = ref<RejectReason | ''>(props.claim.rejectReason ?? '')
const rejectReasons: RejectReason[] = ['Jatuh/Benturan', 'Terkena Air', 'Modifikasi', 'Pemakaian Wajar']

function saveRejectReason() {
  if (rejectReasonSel.value) props.claim.rejectReason = rejectReasonSel.value
}

function acceptPaidRepair() {
  saveRejectReason()
  props.claim.isPaidRepair = true
  props.claim.outcome = 'Repair'
  props.claim.repair = emptyRepair()
  props.claim.status = 'Diproses'
  emit('action', t('sp.tPaidAccepted'))
}

function declinePaidRepair() {
  saveRejectReason()
  props.claim.returnedWithoutRepair = true
  emit('action', t('sp.tReturned'))
}

// ---- Handover ----
const handoverMethod = ref<HandoverMethod | ''>(props.claim.handover?.method ?? '')
const courierName = ref(props.claim.handover?.courier ?? '')
const awbNum = ref(props.claim.handover?.awb ?? '')

function confirmHandover() {
  if (!handoverMethod.value) return
  props.claim.handover = {
    method: handoverMethod.value,
    courier: courierName.value,
    awb: awbNum.value,
    confirmed: true,
  }
  props.claim.status = 'Selesai'
  emit('action', t('sp.tHandover'))
}
</script>

<template>
  <div class="station">
    <div class="card head">
      <button class="ghost" @click="emit('back')">{{ t('sp.back') }}</button>
      <div class="head-info">
        <h3>{{ t('sp.title') }} — {{ claim.id }}</h3>
        <p class="sub">{{ claim.product }} · IMEI {{ claim.imei }}</p>
      </div>
      <span v-if="claim.outcome" class="pill" :class="claim.outcome === 'Tukar Baru' ? 'info' : 'neutral'">
        {{ t('outcome.' + claim.outcome) }}
        <template v-if="claim.isPaidRepair"> · {{ t('sp.paidBadge') }}</template>
      </span>
      <span class="pill" :class="statusClass[claim.status]">{{ t('cstatus.' + claim.status) }}</span>
    </div>

    <div class="grid">
      <!-- Side: claim summary + stepper -->
      <div class="card side">
        <h4>{{ t('od.customer') }}</h4>
        <p class="strong">{{ claim.customer }}</p>
        <p class="muted">{{ claim.phone }}</p>
        <div class="chan-row">
          <span class="chip" aria-hidden="true">{{ channelInitials[claim.channel] }}</span>
          <p class="muted">{{ t('sc.soldVia') }} {{ claim.channel }} · {{ claim.saleDate }}</p>
        </div>

        <template v-if="warranty">
          <div class="meter">
            <div class="meter-fill" :style="{ width: (warranty.remainingDays / WARRANTY_DAYS) * 100 + '%' }"></div>
          </div>
          <p class="muted small">
            {{ t('sc.remainingDays', { d: warranty.remainingDays, total: WARRANTY_DAYS }) }} ·
            {{ t('sc.activeUntil', { date: formatDemoDate(warranty.endDate) }) }}
          </p>
        </template>

        <p class="defect-line"><strong>{{ t('cd.defect') }}:</strong> {{ claim.defect }}</p>

        <h4 class="stepper-h">{{ t('od.history') }}</h4>
        <ol class="timeline" :class="{ cancelled: claim.status === 'Ditolak' }">
          <li v-for="(stage, i) in stages" :key="stage" :class="{ done: i < doneCount }">
            {{ t('cstatus.' + stage) }}
          </li>
          <li v-if="claim.status === 'Ditolak'" class="cancel">{{ t('cstatus.Ditolak') }}</li>
        </ol>
      </div>

      <!-- Main: active step content -->
      <div class="card main">
        <!-- Step: Intake (Klaim Diterima) -->
        <template v-if="claim.status === 'Klaim Diterima'">
          <p class="step-label">{{ t('sp.stepIntake') }}</p>
          <h4>{{ t('sp.completeness') }}</h4>
          <div class="chips">
            <button
              v-for="item in intakeChecklist"
              :key="item"
              class="chip-btn"
              :class="{ on: completeness.includes(item) }"
              @click="toggleItem(item)"
            >
              {{ t('item.' + item) }}
            </button>
          </div>

          <h4>{{ t('sp.condition') }}</h4>
          <div class="chips">
            <button
              v-for="c in (['Baik', 'Ada Lecet', 'Ada Retak', 'Rusak Berat'] as PhysicalCondition[])"
              :key="c"
              class="chip-btn"
              :class="{ on: condition === c, warnChip: c !== 'Baik' }"
              @click="condition = c"
            >
              {{ t('cond.' + c) }}
            </button>
          </div>

          <h4>{{ t('sp.intakeNotes') }}</h4>
          <textarea v-model="intakeNotes" :placeholder="t('sp.intakeNotesPlaceholder')" rows="2"></textarea>

          <div class="actions">
            <p v-if="!condition" class="hint">{{ t('sp.selectCondition') }}</p>
            <button class="cta" :disabled="!condition" @click="confirmIntake">{{ t('ca.confirmUnit') }}</button>
          </div>
        </template>

        <!-- Step: Intake done, waiting to start diagnosis (Unit Diterima) -->
        <template v-else-if="claim.status === 'Unit Diterima'">
          <p class="step-label">{{ t('sp.stepIntake') }}</p>
          <div v-if="claim.intake" class="summary">
            <p><strong>{{ t('sp.completeness') }}:</strong> {{ claim.intake.completeness.map(i => t('item.' + i)).join(', ') || '—' }}</p>
            <p><strong>{{ t('sp.condition') }}:</strong> {{ t('cond.' + claim.intake.condition) }}</p>
            <p v-if="claim.intake.notes"><strong>{{ t('sp.intakeNotes') }}:</strong> {{ claim.intake.notes }}</p>
          </div>
          <div class="actions">
            <button class="cta" @click="startDiagnosis">{{ t('ca.startDiag') }}</button>
          </div>
        </template>

        <!-- Step: Diagnosis -->
        <template v-else-if="claim.status === 'Diagnosa'">
          <p class="step-label">{{ t('sp.stepDiagnosis') }}</p>
          <h4>{{ t('sp.defectCode') }}</h4>
          <select v-model="defectCode" class="select">
            <option value="" disabled>{{ t('sp.chooseDefect') }}</option>
            <option v-for="d in defectCodes" :key="d" :value="d">{{ t('defect.' + d) }}</option>
          </select>

          <h4>{{ t('sp.diagNotes') }}</h4>
          <textarea v-model="diagNotes" :placeholder="t('sp.diagNotesPlaceholder')" rows="3"></textarea>

          <div class="actions">
            <p v-if="!defectCode" class="hint">{{ t('sp.chooseDefectFirst') }}</p>
            <p v-else class="hint label-only">{{ t('sp.decision') }}</p>
            <button class="cta" :disabled="!defectCode" @click="approveNew">{{ t('ca.approveNew') }}</button>
            <div class="row">
              <button class="ghost" :disabled="!defectCode" @click="approveRepair">{{ t('ca.approveRepair') }}</button>
              <button class="danger" :disabled="!defectCode" @click="rejectClaim">{{ t('ca.reject') }}</button>
            </div>
          </div>
        </template>

        <!-- Step: Processing — Tukar Baru -->
        <template v-else-if="claim.status === 'Diproses' && claim.outcome === 'Tukar Baru'">
          <p class="step-label">{{ t('sp.stepProcessing') }} — {{ t('outcome.Tukar Baru') }}</p>
          <div class="result found">
            <p class="strong">{{ t('sp.allocatedTitle') }}</p>
            <p class="mono new-imei">{{ t('cd.newImei') }}: {{ claim.newImei }}</p>
          </div>
          <p class="note">{{ t('sp.oldUnitRouting', { imei: claim.imei, wh: 'Gudang Shenlong Reject' }) }}</p>

          <div class="actions">
            <button v-if="!claim.oldUnitRouted" class="ghost full" @click="confirmRouting">
              {{ t('sp.confirmRouting') }}
            </button>
            <p v-else class="hint ok-text">{{ t('sp.routedConfirmed') }}</p>
            <button class="cta" :disabled="!claim.oldUnitRouted" @click="proceedFromReplace">
              {{ t('sp.proceedShipping') }}
            </button>
          </div>
        </template>

        <!-- Step: Processing — Repair -->
        <template v-else-if="claim.status === 'Diproses' && claim.outcome === 'Repair' && claim.repair">
          <p class="step-label">{{ t('sp.stepProcessing') }} — {{ t('outcome.Repair') }}</p>

          <!-- 1. Parts check -->
          <div v-if="!claim.repair.partsChecked" class="actions">
            <button class="cta" @click="checkParts">{{ t('sp.checkParts') }}</button>
          </div>
          <template v-else>
            <p class="hint">
              {{ t('sp.checkParts') }}:
              <strong :class="claim.repair.partsAvailable ? 'ok-text' : 'bad-text'">
                {{ claim.repair.partsAvailable ? t('sp.partsAvailable') : t('sp.partsUnavailable') }}
              </strong>
            </p>

            <template v-if="!claim.repair.partsAvailable">
              <div v-if="!claim.repair.partsOrdered" class="actions">
                <button class="ghost full" @click="orderParts">{{ t('sp.orderParts') }}</button>
              </div>
              <div v-else-if="!claim.repair.partsArrived" class="actions">
                <p class="hint">{{ t('sp.partsOrderedNote') }}</p>
                <button class="ghost full" @click="markPartsArrived">{{ t('sp.partsArrived') }}</button>
              </div>
            </template>

            <!-- 2. Repair -->
            <template v-if="claim.repair.partsAvailable || claim.repair.partsArrived">
              <div v-if="!claim.repair.repairStarted" class="actions">
                <button class="cta" @click="startRepair">{{ t('sp.startRepair') }}</button>
              </div>
              <template v-else-if="!claim.repair.repairDone">
                <p class="hint">{{ t('sp.repairInProgress') }}</p>
                <div class="actions">
                  <button class="cta" @click="finishRepair">{{ t('sp.finishRepair') }}</button>
                </div>
              </template>

              <!-- 3. QC recheck -->
              <template v-else>
                <h4>{{ t('sp.qcRecheck') }}</h4>
                <label class="check-row"><input v-model="claim.repair.qcChecks.scan" type="checkbox" />{{ t('sp.qcScan') }}</label>
                <label class="check-row"><input v-model="claim.repair.qcChecks.power" type="checkbox" />{{ t('sp.qcPower') }}</label>
                <label class="check-row"><input v-model="claim.repair.qcChecks.buttons" type="checkbox" />{{ t('sp.qcButtons') }}</label>
                <label class="check-row"><input v-model="claim.repair.qcChecks.battery" type="checkbox" />{{ t('sp.qcBattery') }}</label>
                <label class="check-row"><input v-model="claim.repair.qcChecks.connectivity" type="checkbox" />{{ t('sp.qcConn') }}</label>

                <div class="actions">
                  <p v-if="!qcAllPassed" class="hint">{{ t('sp.qcIncomplete') }}</p>
                  <button v-if="!qcConfirmed" class="cta" :disabled="!qcAllPassed" @click="finishQc">
                    {{ t('sp.finishQc') }}
                  </button>
                  <button v-else class="cta" @click="proceedFromRepair">{{ t('sp.proceedShipping') }}</button>
                </div>
              </template>
            </template>
          </template>
        </template>

        <!-- Step: Rejected -->
        <template v-else-if="claim.status === 'Ditolak'">
          <p class="step-label">{{ t('sp.rejectedTitle') }}</p>
          <h4>{{ t('sp.rejectReason') }}</h4>
          <select v-model="rejectReasonSel" class="select" :disabled="claim.returnedWithoutRepair">
            <option value="" disabled>{{ t('sp.chooseDefect') }}</option>
            <option v-for="r in rejectReasons" :key="r" :value="r">{{ t('rj.' + r) }}</option>
          </select>

          <template v-if="!claim.returnedWithoutRepair">
            <h4 class="offer-h">{{ t('sp.offerPaid') }}</h4>
            <div class="actions">
              <button class="cta" :disabled="!rejectReasonSel" @click="acceptPaidRepair">
                {{ t('sp.customerAccepts') }}
              </button>
              <button class="ghost full" :disabled="!rejectReasonSel" @click="declinePaidRepair">
                {{ t('sp.customerDeclines') }}
              </button>
            </div>
          </template>
          <p v-else class="note">{{ t('sp.returnedNoRepair') }}</p>

          <div v-if="claim.returnedWithoutRepair" class="actions">
            <button class="cta" @click="emit('back')">{{ t('sp.backToList') }}</button>
          </div>
        </template>

        <!-- Step: Handover -->
        <template v-else-if="claim.status === 'Dikirim'">
          <p class="step-label">{{ t('sp.stepHandover') }}</p>
          <h4>{{ t('sp.method') }}</h4>
          <div class="chips">
            <button
              class="chip-btn"
              :class="{ on: handoverMethod === 'Diambil di Service Center' }"
              @click="handoverMethod = 'Diambil di Service Center'"
            >
              {{ t('sp.methodPickup') }}
            </button>
            <button
              class="chip-btn"
              :class="{ on: handoverMethod === 'Dikirim via Kurir' }"
              @click="handoverMethod = 'Dikirim via Kurir'"
            >
              {{ t('sp.methodCourier') }}
            </button>
          </div>

          <template v-if="handoverMethod === 'Dikirim via Kurir'">
            <h4>{{ t('sp.courierName') }}</h4>
            <input v-model="courierName" class="text-input" :placeholder="t('sp.courierPlaceholder')" />
            <h4>{{ t('sp.awb') }}</h4>
            <input v-model="awbNum" class="text-input" :placeholder="t('sp.awbPlaceholder')" />
          </template>

          <div class="actions">
            <p v-if="!handoverMethod" class="hint">{{ t('sp.selectMethod') }}</p>
            <button class="cta" :disabled="!handoverMethod" @click="confirmHandover">
              {{ t('sp.confirmHandover') }}
            </button>
          </div>
        </template>

        <!-- Step: Done -->
        <template v-else-if="claim.status === 'Selesai'">
          <div class="complete">
            <p class="complete-icon" aria-hidden="true">✓</p>
            <h3>{{ t('sp.doneTitle') }}</h3>
            <p class="complete-sub">{{ t('sp.doneSub') }}</p>
            <p v-if="claim.handover" class="note center">
              {{ t('sp.method') }}: {{ t(claim.handover.method === 'Dikirim via Kurir' ? 'sp.methodCourier' : 'sp.methodPickup') }}
              <template v-if="claim.handover.awb"> · {{ claim.handover.courier }} {{ claim.handover.awb }}</template>
            </p>
            <button class="cta" @click="emit('back')">{{ t('sp.backToList') }}</button>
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

h4 {
  margin: 14px 0 8px;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--ink-3);
}

h4:first-child {
  margin-top: 0;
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

.ghost:disabled {
  opacity: 0.45;
  cursor: default;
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

/* Side */
.side {
  padding: 18px 20px;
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

.muted.small {
  font-size: 11px;
}

.chan-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
}

.chan-row .muted {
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

.defect-line {
  margin: 14px 0 0;
  font-size: 12px;
  color: var(--ink-2);
  line-height: 1.5;
  padding-top: 12px;
  border-top: 1px solid var(--line);
}

.defect-line strong {
  color: var(--ink);
}

.stepper-h {
  padding-top: 12px;
  border-top: 1px solid var(--line);
}

.timeline {
  list-style: none;
  margin: 0;
  padding: 0;
}

.timeline li {
  position: relative;
  padding: 0 0 12px 20px;
  font-size: 12px;
  color: var(--ink-3);
}

.timeline li::before {
  content: '';
  position: absolute;
  left: 0;
  top: 4px;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: var(--line);
}

.timeline li:not(:last-child)::after {
  content: '';
  position: absolute;
  left: 3.5px;
  top: 14px;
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

/* Main */
.main {
  padding: 20px 24px;
}

.step-label {
  margin: 0 0 4px;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--chart);
}

.chips {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.chip-btn {
  border: 1px solid var(--line);
  background: var(--card);
  color: var(--ink-2);
  font-family: var(--font);
  font-size: 12px;
  font-weight: 500;
  border-radius: 999px;
  padding: 7px 14px;
}

.chip-btn:hover {
  border-color: var(--chart);
}

.chip-btn.on {
  background: var(--ink);
  border-color: var(--ink);
  color: #fff;
  font-weight: 600;
}

.chip-btn.warnChip.on {
  background: var(--status-warn);
  border-color: var(--status-warn);
}

textarea,
.select,
.text-input {
  width: 100%;
  font-family: var(--font);
  font-size: 12.5px;
  color: var(--ink);
  border: 1px solid var(--line);
  border-radius: 8px;
  padding: 9px 12px;
  background: var(--card);
  box-sizing: border-box;
  resize: vertical;
}

textarea:focus,
.select:focus,
.text-input:focus {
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

.actions .row {
  display: flex;
  gap: 8px;
  align-self: stretch;
}

.actions .row > button {
  flex: 1;
}

.hint {
  margin: 0;
  font-size: 12px;
  color: var(--ink-3);
}

.hint.label-only {
  font-weight: 600;
  color: var(--ink-2);
}

.ok-text {
  color: var(--status-good);
}

.bad-text {
  color: var(--status-bad);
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

.danger {
  border: 1.5px solid var(--status-bad);
  border-radius: 10px;
  background: var(--card);
  color: var(--status-bad);
  font-family: var(--font);
  font-size: 12.5px;
  font-weight: 600;
  padding: 10px 14px;
}

.danger:hover {
  background: var(--status-bad-bg);
}

.danger:disabled {
  opacity: 0.45;
  cursor: default;
}

.summary {
  background: var(--bg);
  border-radius: 10px;
  padding: 12px 14px;
}

.summary p {
  margin: 0 0 4px;
  font-size: 12.5px;
  color: var(--ink-2);
}

.summary p:last-child {
  margin-bottom: 0;
}

.summary strong {
  color: var(--ink);
}

.result {
  border-radius: 10px;
  padding: 14px 16px;
}

.result.found {
  background: var(--status-good-bg);
}

.mono {
  font-variant-numeric: tabular-nums;
}

.new-imei {
  margin: 4px 0 0;
  font-size: 13px;
  font-weight: 700;
  color: var(--status-good);
}

.note {
  margin: 12px 0 0;
  font-size: 12px;
  color: var(--ink-2);
  line-height: 1.5;
}

.note.center {
  text-align: center;
}

.offer-h {
  margin-top: 18px;
}

.check-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12.5px;
  color: var(--ink);
  padding: 6px 0;
  cursor: pointer;
}

.check-row input {
  width: 15px;
  height: 15px;
  accent-color: var(--chart);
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

.pill.info { color: var(--status-info); background: var(--status-info-bg); }
.pill.warn { color: var(--status-warn); background: var(--status-warn-bg); }
.pill.neutral { color: var(--status-neutral); background: var(--status-neutral-bg); }
.pill.good { color: var(--status-good); background: var(--status-good-bg); }
.pill.bad { color: var(--status-bad); background: var(--status-bad-bg); }
</style>
