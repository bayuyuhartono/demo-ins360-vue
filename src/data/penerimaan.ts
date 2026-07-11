/**
 * Inbound receiving (Penerimaan Barang) — DOs from the importir (Polaris)
 * entering Gudang Shenlong through the QC Engine: container opened, every
 * unit scanned one-by-one, product data saved with its IMEI, box stickers
 * printed per IMEI group. Passed units become live stock; rejected units
 * go to Gudang Shenlong Reject.
 *
 * The list is reactive: the QC scan station mutates it live (in memory only —
 * refresh resets), so the Penerimaan stats and the sidebar badge follow along.
 */
import { computed, reactive } from 'vue'

export type DOStatus = 'Menunggu QC' | 'QC Berjalan' | 'Selesai'
export type CaptureMethod = 'OCR' | 'Manual'

export interface DOLine {
  product: string
  sku: string
  /** Quantity stated on the delivery order. */
  expected: number
  /** Units scanned so far by the QC Engine. */
  scanned: number
  passed: number
  rejected: number
  /** Sample of registered IMEIs (first units) — full list lives in Engine 360. */
  imeiSample: string[]
}

export interface DeliveryOrder {
  id: string
  /** DO document number from Polaris. */
  doNumber: string
  supplier: string
  container: string
  capture: CaptureMethod
  arrival: string
  status: DOStatus
  lines: DOLine[]
  /** Number of box stickers printed for IMEI grouping. */
  boxStickers: number
}

export const deliveryOrders: DeliveryOrder[] = reactive([
  {
    id: 'RCV/2026/07/018',
    doNumber: 'DO/PLR/2026/0711-02',
    supplier: 'PT Polaris Distribusi Nusantara',
    container: 'TEMU 512884-7',
    capture: 'OCR',
    arrival: '11 Jul 2026, 08:15',
    status: 'Menunggu QC',
    boxStickers: 0,
    lines: [
      { product: 'Insta360 X5 — Standard Bundle', sku: 'CAM-X5-STD', expected: 60, scanned: 0, passed: 0, rejected: 0, imeiSample: [] },
      { product: 'Insta360 GO 3S', sku: 'CAM-GO3S', expected: 40, scanned: 0, passed: 0, rejected: 0, imeiSample: [] },
      { product: 'Battery X5', sku: 'ACC-BATX5', expected: 120, scanned: 0, passed: 0, rejected: 0, imeiSample: [] },
    ],
  },
  {
    id: 'RCV/2026/07/017',
    doNumber: 'DO/PLR/2026/0710-11',
    supplier: 'PT Polaris Distribusi Nusantara',
    container: 'TGHU 809231-0',
    capture: 'OCR',
    arrival: '10 Jul 2026, 13:40',
    status: 'QC Berjalan',
    boxStickers: 14,
    lines: [
      { product: 'Insta360 Ace Pro 2', sku: 'CAM-ACE2', expected: 50, scanned: 34, passed: 33, rejected: 1, imeiSample: ['358220417702114', '358220417702128'] },
      { product: 'Selfie Stick 114cm', sku: 'ACC-SS114', expected: 200, scanned: 200, passed: 198, rejected: 2, imeiSample: [] },
      { product: 'Lens Guard X4', sku: 'ACC-LGX4', expected: 150, scanned: 96, passed: 96, rejected: 0, imeiSample: [] },
    ],
  },
  {
    id: 'RCV/2026/07/016',
    doNumber: 'DO/PLR/2026/0708-05',
    supplier: 'PT Polaris Distribusi Nusantara',
    container: 'MSKU 220417-3',
    capture: 'Manual',
    arrival: '8 Jul 2026, 09:20',
    status: 'Selesai',
    boxStickers: 38,
    lines: [
      { product: 'Insta360 X5 — Standard Bundle', sku: 'CAM-X5-STD', expected: 80, scanned: 80, passed: 79, rejected: 1, imeiSample: ['356901224417502', '356901224417516'] },
      { product: 'Insta360 GO 3S', sku: 'CAM-GO3S', expected: 60, scanned: 58, passed: 58, rejected: 0, imeiSample: ['352114559011940', '352114559012388'] },
      { product: 'Tempered Film GO 3S', sku: 'ACC-TFGO3S', expected: 500, scanned: 500, passed: 500, rejected: 0, imeiSample: [] },
    ],
  },
  {
    id: 'RCV/2026/07/015',
    doNumber: 'DO/PLR/2026/0704-09',
    supplier: 'PT Polaris Distribusi Nusantara',
    container: 'CAIU 771203-5',
    capture: 'OCR',
    arrival: '4 Jul 2026, 15:05',
    status: 'Selesai',
    boxStickers: 26,
    lines: [
      { product: 'Insta360 GO 3S', sku: 'CAM-GO3S', expected: 100, scanned: 100, passed: 97, rejected: 3, imeiSample: ['352114559010021', '352114559010035'] },
      { product: 'Fast Charge Hub X5', sku: 'ACC-FCHX5', expected: 80, scanned: 80, passed: 80, rejected: 0, imeiSample: [] },
      { product: 'Carrying Case Mini', sku: 'ACC-CCM', expected: 150, scanned: 150, passed: 149, rejected: 1, imeiSample: [] },
    ],
  },
  {
    id: 'RCV/2026/07/014',
    doNumber: 'DO/PLR/2026/0701-01',
    supplier: 'PT Polaris Distribusi Nusantara',
    container: 'TEMU 498812-1',
    capture: 'Manual',
    arrival: '1 Jul 2026, 10:30',
    status: 'Selesai',
    boxStickers: 41,
    lines: [
      { product: 'Insta360 X5 — Standard Bundle', sku: 'CAM-X5-STD', expected: 100, scanned: 100, passed: 98, rejected: 2, imeiSample: ['356901224415110', '356901224415124'] },
      { product: 'Battery X5', sku: 'ACC-BATX5', expected: 200, scanned: 200, passed: 200, rejected: 0, imeiSample: [] },
      { product: 'Sticky Lens Guard X5', sku: 'ACC-LGX5', expected: 300, scanned: 300, passed: 297, rejected: 3, imeiSample: [] },
    ],
  },
])

export function lineTotals(d: DeliveryOrder) {
  return d.lines.reduce(
    (acc, l) => ({
      expected: acc.expected + l.expected,
      scanned: acc.scanned + l.scanned,
      passed: acc.passed + l.passed,
      rejected: acc.rejected + l.rejected,
    }),
    { expected: 0, scanned: 0, passed: 0, rejected: 0 },
  )
}

/** DOs not yet fully processed — drives the sidebar badge. */
export const pendingQC = computed(
  () => deliveryOrders.filter((d) => d.status !== 'Selesai').length,
)

const all = computed(() => deliveryOrders.map(lineTotals))
export const unitsReceived = computed(() => all.value.reduce((s, t) => s + t.scanned, 0))
export const unitsPassed = computed(() => all.value.reduce((s, t) => s + t.passed, 0))
export const unitsRejected = computed(() => all.value.reduce((s, t) => s + t.rejected, 0))
export const qcPassRate = computed(
  () => (unitsPassed.value / (unitsPassed.value + unitsRejected.value)) * 100,
)
