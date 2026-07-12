/**
 * Service Center — warranty claims. The IMEI registry (units sold in
 * orders.ts plus a few earlier sales) drives warranty validation: an IMEI
 * not in the registry is a grey-market unit and is auto-rejected.
 *
 * Claims are reactive: the claim drawer advances them through the flow
 * (terima unit → diagnosa → Tukar Baru / Repair / Tolak → dikirim →
 * selesai) live, in memory only.
 */
import { computed, reactive } from 'vue'
import { orders, type Channel } from './orders'

export type ClaimStatus =
  | 'Klaim Diterima'
  | 'Unit Diterima'
  | 'Diagnosa'
  | 'Diproses'
  | 'Dikirim'
  | 'Selesai'
  | 'Ditolak'

export type ClaimOutcome = 'Tukar Baru' | 'Repair'

export type PhysicalCondition = 'Baik' | 'Ada Lecet' | 'Ada Retak' | 'Rusak Berat'

export type DefectCode =
  | 'Baterai'
  | 'Layar'
  | 'Lensa'
  | 'Firmware'
  | 'Body'
  | 'Lainnya'

export type RejectReason = 'Jatuh/Benturan' | 'Terkena Air' | 'Modifikasi' | 'Pemakaian Wajar'

export type HandoverMethod = 'Diambil di Service Center' | 'Dikirim via Kurir'

/** Physical intake — captured when the unit is first logged in at the counter. */
export interface ClaimIntake {
  /** Accessories confirmed present with the unit. */
  completeness: string[]
  condition: PhysicalCondition | null
  notes: string
}

/** Technician diagnosis — captured before the Tukar Baru / Repair / Tolak decision. */
export interface ClaimDiagnosis {
  defectCode: DefectCode | null
  notes: string
}

/** Repair sub-flow state — only populated when outcome is Repair. */
export interface ClaimRepair {
  partsChecked: boolean
  partsAvailable: boolean | null
  partsOrdered: boolean
  partsArrived: boolean
  repairStarted: boolean
  repairDone: boolean
  qcChecks: { scan: boolean; power: boolean; buttons: boolean; battery: boolean; connectivity: boolean }
}

/** Handover to the customer — the final step before Selesai. */
export interface ClaimHandover {
  method: HandoverMethod | null
  courier: string
  awb: string
  confirmed: boolean
}

export interface Claim {
  id: string
  imei: string
  product: string
  customer: string
  phone: string
  channel: Channel
  /** Sale date of the unit — starts the warranty clock. */
  saleDate: string
  /** Customer-reported issue (free text, stays as entered). */
  defect: string
  created: string
  status: ClaimStatus
  outcome?: ClaimOutcome
  /** Replacement unit IMEI, set when Tukar Baru is approved. */
  newImei?: string
  /** True once the defective unit's move to Gudang Reject is confirmed (Tukar Baru path). */
  oldUnitRouted?: boolean
  /** Set when a rejected claim's paid repair offer is accepted — routes back into Repair. */
  isPaidRepair?: boolean
  /** Set when the customer declines the paid-repair offer — claim stays Ditolak, terminal. */
  returnedWithoutRepair?: boolean
  rejectReason?: RejectReason
  intake?: ClaimIntake
  diagnosis?: ClaimDiagnosis
  repair?: ClaimRepair
  handover?: ClaimHandover
}

export const intakeChecklist = ['Unit', 'Charger', 'Box', 'Kabel USB', 'Kartu Garansi']

export function emptyRepair(): ClaimRepair {
  return {
    partsChecked: false,
    partsAvailable: null,
    partsOrdered: false,
    partsArrived: false,
    repairStarted: false,
    repairDone: false,
    qcChecks: { scan: false, power: false, buttons: false, battery: false, connectivity: false },
  }
}

/** Deterministic per-claim parts availability, so the demo replays the same way. */
export function partsAvailableFor(claim: Claim): boolean {
  return (claim.id.charCodeAt(claim.id.length - 1) + claim.imei.length) % 2 === 0
}

/** The demo's "today" — matches the rest of the dummy data. */
export const DEMO_TODAY = new Date(2026, 6, 11)
export const WARRANTY_DAYS = 365

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** Parses the demo date format '11 Jul 2026' (time part, if any, is ignored). */
function parseDemoDate(s: string): Date {
  const [day, mon, year] = s.split(',')[0].trim().split(' ')
  return new Date(Number(year), MONTHS.indexOf(mon), Number(day))
}

export function formatDemoDate(d: Date): string {
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`
}

export interface RegisteredUnit {
  imei: string
  product: string
  channel: Channel
  customer: string
  saleDate: string
}

/** Units sold before the current order list (older sales the claims reference). */
const earlierSales: RegisteredUnit[] = [
  { imei: '356901224415110', product: 'Insta360 X5 — Standard Bundle', channel: 'Shopee', customer: 'Rudi Hartawan', saleDate: '2 Jul 2026' },
  { imei: '356901224415124', product: 'Insta360 X5 — Standard Bundle', channel: 'Tokopedia', customer: 'Sinta Melati', saleDate: '3 Jul 2026' },
  { imei: '352114559010021', product: 'Insta360 GO 3S', channel: 'TikTok Shop', customer: 'Andre Kurniawan', saleDate: '6 Jul 2026' },
  { imei: '352114559010035', product: 'Insta360 GO 3S', channel: 'Webstore', customer: 'Lia Amanda', saleDate: '7 Jul 2026' },
]

/** IMEI → sale record, from current orders + earlier sales. */
const registry = new Map<string, RegisteredUnit>()
for (const unit of earlierSales) registry.set(unit.imei, unit)
for (const o of orders) {
  for (const p of o.products) {
    for (const imei of p.imei ?? []) {
      registry.set(imei, {
        imei,
        product: p.name,
        channel: o.channel,
        customer: o.customer,
        saleDate: o.date,
      })
    }
  }
}

export interface WarrantyInfo extends RegisteredUnit {
  endDate: Date
  remainingDays: number
}

/** Returns warranty info for a registered IMEI, or null for grey-market units. */
export function checkWarranty(imei: string): WarrantyInfo | null {
  const unit = registry.get(imei.trim())
  if (!unit) return null
  const sold = parseDemoDate(unit.saleDate)
  const endDate = new Date(sold.getTime() + WARRANTY_DAYS * 86_400_000)
  const remainingDays = Math.max(
    0,
    Math.ceil((endDate.getTime() - DEMO_TODAY.getTime()) / 86_400_000),
  )
  return { ...unit, endDate, remainingDays }
}

/** Sample IMEIs for the check widget — last one is deliberately unregistered. */
export const sampleImeis = ['356901224418823', '352114559011940', '999000111222333']

export const claims: Claim[] = reactive([
  {
    id: 'CLM/2026/07/021', imei: '356901224418823', product: 'Insta360 X5 — Standard Bundle',
    customer: 'Kartika Sari', phone: '+62 811-8899-0011', channel: 'Webstore', saleDate: '11 Jul 2026',
    defect: 'Unit mati total saat unboxing (DOA)', created: '11 Jul 2026, 10:02', status: 'Klaim Diterima',
  },
  {
    id: 'CLM/2026/07/020', imei: '352114559011940', product: 'Insta360 GO 3S',
    customer: 'Putri Ayu', phone: '+62 822-1100-2233', channel: 'Webstore', saleDate: '10 Jul 2026',
    defect: 'Layar berkedip saat merekam', created: '11 Jul 2026, 09:10', status: 'Unit Diterima',
    intake: { completeness: ['Unit', 'Box', 'Kartu Garansi'], condition: 'Baik', notes: 'Unit lengkap, tidak ada kerusakan fisik terlihat.' },
  },
  {
    id: 'CLM/2026/07/019', imei: '356901224417516', product: 'Insta360 X5 — Standard Bundle',
    customer: 'CV Optima Gadget', phone: '+62 31-8420-5511', channel: 'Authorized Dealer', saleDate: '10 Jul 2026',
    defect: 'Tidak bisa charging', created: '10 Jul 2026, 17:40', status: 'Diagnosa',
    intake: { completeness: ['Unit', 'Charger', 'Box', 'Kabel USB'], condition: 'Baik', notes: '' },
  },
  {
    id: 'CLM/2026/07/018', imei: '356901224415110', product: 'Insta360 X5 — Standard Bundle',
    customer: 'Rudi Hartawan', phone: '+62 812-7712-3344', channel: 'Shopee', saleDate: '2 Jul 2026',
    defect: 'Lensa berembun dari dalam', created: '9 Jul 2026, 14:22', status: 'Diproses',
    outcome: 'Tukar Baru', newImei: '356901224423001', oldUnitRouted: false,
    intake: { completeness: ['Unit', 'Box'], condition: 'Baik', notes: '' },
    diagnosis: { defectCode: 'Lensa', notes: 'Embun terlihat di antara lapisan lensa, indikasi seal rusak dari pabrik.' },
  },
  {
    id: 'CLM/2026/07/017', imei: '352114559010021', product: 'Insta360 GO 3S',
    customer: 'Andre Kurniawan', phone: '+62 838-6611-2299', channel: 'TikTok Shop', saleDate: '6 Jul 2026',
    defect: 'Tombol shutter macet', created: '9 Jul 2026, 11:05', status: 'Diproses', outcome: 'Repair',
    intake: { completeness: ['Unit', 'Charger'], condition: 'Ada Lecet', notes: 'Lecet minor di sisi body, tidak mempengaruhi fungsi.' },
    diagnosis: { defectCode: 'Body', notes: 'Tombol shutter tersangkut, kemungkinan ada kotoran/pasir di mekanisme.' },
    repair: { partsChecked: true, partsAvailable: true, partsOrdered: false, partsArrived: false, repairStarted: true, repairDone: false, qcChecks: { scan: false, power: false, buttons: false, battery: false, connectivity: false } },
  },
  {
    id: 'CLM/2026/07/016', imei: '352114559010035', product: 'Insta360 GO 3S',
    customer: 'Lia Amanda', phone: '+62 811-9922-8833', channel: 'Webstore', saleDate: '7 Jul 2026',
    defect: 'Speaker tidak mengeluarkan suara', created: '8 Jul 2026, 16:30', status: 'Dikirim', outcome: 'Repair',
    intake: { completeness: ['Unit', 'Box', 'Kartu Garansi'], condition: 'Baik', notes: '' },
    diagnosis: { defectCode: 'Lainnya', notes: 'Modul speaker tidak berfungsi, perlu penggantian modul.' },
    repair: { partsChecked: true, partsAvailable: true, partsOrdered: false, partsArrived: false, repairStarted: true, repairDone: true, qcChecks: { scan: true, power: true, buttons: true, battery: true, connectivity: true } },
    handover: { method: 'Dikirim via Kurir', courier: 'JNE REG', awb: 'JNE0192837900', confirmed: false },
  },
  {
    id: 'CLM/2026/07/015', imei: '356901224415124', product: 'Insta360 X5 — Standard Bundle',
    customer: 'Sinta Melati', phone: '+62 856-4400-7788', channel: 'Tokopedia', saleDate: '3 Jul 2026',
    defect: 'Mati total setelah update firmware', created: '5 Jul 2026, 10:15', status: 'Selesai',
    outcome: 'Tukar Baru', newImei: '356901224422547', oldUnitRouted: true,
    intake: { completeness: ['Unit', 'Charger', 'Box', 'Kabel USB', 'Kartu Garansi'], condition: 'Baik', notes: '' },
    diagnosis: { defectCode: 'Firmware', notes: 'Firmware corrupt, unit tidak bisa booting kembali. Direkomendasikan tukar baru.' },
    handover: { method: 'Dikirim via Kurir', courier: 'SiCepat REG', awb: 'SC000814471102', confirmed: true },
  },
  {
    id: 'CLM/2026/07/014', imei: '356901224417530', product: 'Insta360 X5 — Standard Bundle',
    customer: 'CV Optima Gadget', phone: '+62 31-8420-5511', channel: 'Authorized Dealer', saleDate: '10 Jul 2026',
    defect: 'Body pecah karena terjatuh', created: '10 Jul 2026, 19:00', status: 'Ditolak',
    intake: { completeness: ['Unit'], condition: 'Rusak Berat', notes: 'Body retak parah di sisi kanan, indikasi benturan keras.' },
    diagnosis: { defectCode: 'Body', notes: 'Kerusakan akibat benturan/jatuh, di luar cakupan garansi pabrik.' },
    rejectReason: 'Jatuh/Benturan',
  },
])

/** Claims still moving through the flow — drives the sidebar badge. */
export const claimsInProcess = computed(
  () => claims.filter((c) => c.status !== 'Selesai' && c.status !== 'Ditolak').length,
)

let replacementCounter = 356901224423100

/** Allocates the next replacement-unit IMEI for an approved Tukar Baru. */
export function nextReplacementImei(): string {
  replacementCounter += 3
  return String(replacementCounter)
}

let claimCounter = 21

/**
 * Creates a new claim from an already-validated IMEI (see checkWarranty) and
 * inserts it at the top of the list at 'Klaim Diterima'. Returns null if the
 * IMEI isn't in the registry — callers must validate before calling this.
 */
export function createClaim(params: { imei: string; phone: string; defect: string }): Claim | null {
  const unit = checkWarranty(params.imei)
  if (!unit) return null

  claimCounter += 1
  const claim: Claim = {
    id: `CLM/2026/07/${String(claimCounter).padStart(3, '0')}`,
    imei: unit.imei,
    product: unit.product,
    customer: unit.customer,
    phone: params.phone.trim(),
    channel: unit.channel,
    saleDate: unit.saleDate,
    defect: params.defect.trim(),
    created: `${formatDemoDate(DEMO_TODAY)}, ${new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}`,
    status: 'Klaim Diterima',
  }
  claims.unshift(claim)
  return claim
}
