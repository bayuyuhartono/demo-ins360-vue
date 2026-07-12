/**
 * Packing team worklist — proof-of-packing recording for orders at 'Siap Kirim'.
 * Mirrors the QC Engine pattern on the inbound side: a queue screen plus a
 * dedicated station that walks one order through verify → record (or skip
 * with a reason) → mark shipped. The recording is simulated (no real camera)
 * and lives on the order itself (`order.packing`), so it stays visible from
 * the Pesanan screen's order drawer too.
 */
import { computed } from 'vue'
import { orders, type PackingSkipReason } from './orders'

export const packingSkipReasons: PackingSkipReason[] = [
  'Kamera Rusak',
  'Barang Nilai Rendah',
  'Lainnya',
]

/** Orders ready for the packing team right now. */
export const packingQueue = computed(() => orders.filter((o) => o.status === 'Siap Kirim'))

export const packedCount = computed(
  () => orders.filter((o) => o.packing && !o.packing.skipped).length,
)

export const skippedCount = computed(() => orders.filter((o) => o.packing?.skipped).length)

export const avgPackingSeconds = computed(() => {
  const withDuration = orders.filter((o) => o.packing && !o.packing.skipped)
  if (withDuration.length === 0) return 0
  return Math.round(
    withDuration.reduce((sum, o) => sum + (o.packing?.durationSec ?? 0), 0) / withDuration.length,
  )
})

export function formatDuration(totalSec: number): string {
  const m = Math.floor(totalSec / 60)
  const s = totalSec % 60
  return `${m}:${String(s).padStart(2, '0')}`
}
