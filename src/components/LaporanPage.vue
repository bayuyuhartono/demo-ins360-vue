<script setup lang="ts">
import { computed, ref } from 'vue'
import { channelInitials, channelTypes, formatRupiah, formatCompactRupiah } from '../data/orders'
import {
  dailyRevenue,
  totalRevenue,
  totalOrders,
  averageOrderValue,
  itemsSold,
  channelPerformance,
  topProducts,
  fulfillmentToday,
  imeiScans,
} from '../data/laporan'
import StatCard from './StatCard.vue'
import RevenueChart from './RevenueChart.vue'

const revenueTrend = dailyRevenue.slice(-12).map((d) => d.value)

const maxProductRevenue = Math.max(...topProducts.map((p) => p.revenue))

const fulfillmentIntake = fulfillmentToday[0].value
const matchRate = ((imeiScans.matched / imeiScans.scanned) * 100).toLocaleString('id-ID', {
  maximumFractionDigits: 1,
})

const sortedChannels = computed(() =>
  [...channelPerformance].sort((a, b) => b.revenue - a.revenue),
)

function share(revenue: number) {
  return ((revenue / totalRevenue) * 100).toLocaleString('id-ID', { maximumFractionDigits: 1 })
}

const toast = ref('')
let toastTimer: ReturnType<typeof setTimeout> | undefined

function showToast(message: string) {
  toast.value = message
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (toast.value = ''), 2600)
}
</script>

<template>
  <div class="page">
    <div class="card toolbar">
      <select aria-label="Periode laporan">
        <option>30 hari terakhir</option>
        <option>7 hari terakhir</option>
        <option>Bulan ini</option>
        <option>Bulan lalu</option>
      </select>
      <p class="period">12 Jun – 11 Jul 2026 · dibandingkan periode sebelumnya</p>
      <div class="spacer"></div>
      <button class="ghost" @click="showToast('Laporan diunduh sebagai PDF (demo)')">Unduh PDF</button>
      <button class="cta" @click="showToast('Laporan diekspor ke Excel (demo)')">Ekspor Excel</button>
    </div>

    <section class="stats">
      <StatCard
        label="Total omzet"
        :value="formatCompactRupiah(totalRevenue)"
        :delta="12.4"
        delta-label="vs periode sebelumnya"
        :trend="revenueTrend"
      />
      <StatCard
        label="Total pesanan"
        :value="totalOrders.toLocaleString('id-ID')"
        :delta="9.1"
        delta-label="vs periode sebelumnya"
      />
      <StatCard
        label="Rata-rata nilai pesanan"
        :value="formatRupiah(averageOrderValue)"
        :delta="3"
        delta-label="vs periode sebelumnya"
      />
      <StatCard
        label="Produk terjual"
        :value="itemsSold.toLocaleString('id-ID')"
        :delta="8.2"
        delta-label="vs periode sebelumnya"
      />
    </section>

    <RevenueChart />

    <section class="grid ops">
      <div class="card panel">
        <div class="head">
          <h3>Operasional Gudang — Engine 360</h3>
          <p class="sub">Fulfillment hari ini, 11 Jul 2026 · Gudang Shenlong</p>
        </div>
        <div v-for="(f, i) in fulfillmentToday" :key="f.stage" class="funnel-row">
          <p class="stage">{{ f.stage }}</p>
          <div class="track">
            <div class="bar" :style="{ width: (f.value / fulfillmentIntake) * 100 + '%' }"></div>
          </div>
          <p class="f-val">{{ f.value }}</p>
          <p class="f-pct">
            {{ i === 0 ? '100' : ((f.value / fulfillmentIntake) * 100).toLocaleString('id-ID', { maximumFractionDigits: 1 }) }}%
          </p>
        </div>
      </div>

      <div class="card panel">
        <div class="head">
          <h3>Verifikasi Resi + IMEI</h3>
          <p class="sub">Scan Team Packing di Engine 360, hari ini</p>
        </div>
        <div class="scan-grid">
          <div>
            <p class="scan-label">Total scan IMEI</p>
            <p class="scan-value">{{ imeiScans.scanned }}</p>
          </div>
          <div>
            <p class="scan-label">Cocok</p>
            <p class="scan-value ok">{{ imeiScans.matched }}</p>
          </div>
          <div>
            <p class="scan-label">Selisih</p>
            <p class="scan-value bad">{{ imeiScans.mismatched }}</p>
          </div>
        </div>
        <div class="meter" role="img" :aria-label="`Tingkat kecocokan ${matchRate}%`">
          <div class="meter-fill" :style="{ width: matchRate + '%' }"></div>
        </div>
        <p class="meter-note">
          Tingkat kecocokan <strong>{{ matchRate }}%</strong> — {{ imeiScans.mismatched }} unit selisih
          menunggu pengecekan ulang sebelum diserahkan ke kurir.
        </p>
      </div>
    </section>

    <section class="grid">
      <div class="card panel">
        <div class="head">
          <h3>Produk Terlaris</h3>
          <p class="sub">30 hari terakhir, berdasarkan omzet</p>
        </div>
        <div v-for="(p, i) in topProducts" :key="p.sku" class="prod-row">
          <span class="rank" aria-hidden="true">{{ i + 1 }}</span>
          <div class="prod-info">
            <p class="strong">{{ p.name }}</p>
            <div class="track">
              <div class="bar" :style="{ width: (p.revenue / maxProductRevenue) * 100 + '%' }"></div>
            </div>
          </div>
          <div class="prod-nums">
            <p class="strong">{{ formatCompactRupiah(p.revenue) }}</p>
            <p class="muted">{{ p.sold.toLocaleString('id-ID') }} terjual</p>
          </div>
        </div>
      </div>

      <div class="card panel">
        <div class="head">
          <h3>Performa Channel</h3>
          <p class="sub">30 hari terakhir · {{ totalOrders.toLocaleString('id-ID') }} pesanan</p>
        </div>
        <div class="scroll">
          <table>
            <thead>
              <tr>
                <th>Channel</th>
                <th class="num">Pesanan</th>
                <th class="num">Omzet</th>
                <th class="num">AOV</th>
                <th class="num">Kontribusi</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="c in sortedChannels" :key="c.channel">
                <td>
                  <span class="channel">
                    <span class="chip" aria-hidden="true">{{ channelInitials[c.channel] }}</span>
                    <span>
                      {{ c.channel }}
                      <small>{{ channelTypes[c.channel] }}</small>
                    </span>
                  </span>
                </td>
                <td class="num">{{ c.orders.toLocaleString('id-ID') }}</td>
                <td class="num strong">{{ formatCompactRupiah(c.revenue) }}</td>
                <td class="num">{{ formatCompactRupiah(Math.round(c.revenue / c.orders / 1000) * 1000) }}</td>
                <td class="num muted">{{ share(c.revenue) }}%</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>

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

.toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
  flex-wrap: wrap;
}

.toolbar select {
  font-family: var(--font);
  font-size: 12px;
  color: var(--ink);
  border: 1px solid var(--line);
  border-radius: 8px;
  padding: 9px 10px;
  background: var(--card);
}

.period {
  margin: 0;
  font-size: 12px;
  color: var(--ink-3);
}

.spacer {
  flex: 1;
}

.ghost {
  border: 1px solid var(--line);
  background: var(--card);
  color: var(--ink-2);
  font-size: 12px;
  font-weight: 600;
  border-radius: 8px;
  padding: 9px 14px;
}

.ghost:hover {
  background: var(--bg);
}

.cta {
  border: none;
  border-radius: 8px;
  background: var(--accent);
  color: var(--ink);
  font-size: 12px;
  font-weight: 700;
  padding: 9px 14px;
  transition: filter 0.15s;
}

.cta:hover {
  filter: brightness(0.95);
}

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

.grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
  align-items: start;
}

@media (max-width: 1180px) {
  .grid {
    grid-template-columns: 1fr;
  }
}

.panel {
  padding: 18px 20px;
}

.head {
  margin-bottom: 14px;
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

/* Engine 360 ops */
.grid.ops {
  grid-template-columns: 1.4fr 1fr;
}

@media (max-width: 1180px) {
  .grid.ops {
    grid-template-columns: 1fr;
  }
}

.funnel-row {
  display: grid;
  grid-template-columns: 170px 1fr 40px 48px;
  align-items: center;
  gap: 10px;
  padding: 7px 0;
}

.stage {
  margin: 0;
  font-size: 12px;
  font-weight: 500;
  color: var(--ink-2);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.f-val {
  margin: 0;
  font-size: 12.5px;
  font-weight: 700;
  color: var(--ink);
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.f-pct {
  margin: 0;
  font-size: 11px;
  color: var(--ink-3);
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.funnel-row .track {
  height: 14px;
}

.scan-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
  margin-bottom: 14px;
}

.scan-label {
  margin: 0 0 2px;
  font-size: 11.5px;
  color: var(--ink-2);
}

.scan-value {
  margin: 0;
  font-size: 22px;
  font-weight: 700;
  color: var(--ink);
}

.scan-value.ok {
  color: var(--status-good);
}

.scan-value.bad {
  color: var(--status-bad);
}

.meter {
  height: 8px;
  border-radius: 999px;
  background: var(--status-good-bg);
  overflow: hidden;
}

.meter-fill {
  height: 100%;
  background: var(--status-good);
  border-radius: 999px;
}

.meter-note {
  margin: 10px 0 0;
  font-size: 12px;
  color: var(--ink-2);
  line-height: 1.5;
}

.meter-note strong {
  color: var(--ink);
}

/* Top products */
.prod-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 0;
}

.rank {
  width: 24px;
  height: 24px;
  flex-shrink: 0;
  border-radius: 6px;
  background: var(--bg);
  color: var(--ink-2);
  font-size: 11px;
  font-weight: 700;
  display: grid;
  place-items: center;
}

.prod-row:first-of-type .rank {
  background: var(--accent);
  color: var(--ink);
}

.prod-info {
  flex: 1;
  min-width: 0;
}

.prod-info .strong {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.track {
  height: 10px;
  margin-top: 4px;
}

.bar {
  height: 100%;
  background: var(--chart);
  border-radius: 0 4px 4px 0;
  min-width: 3px;
}

.prod-nums {
  text-align: right;
  flex-shrink: 0;
}

.strong {
  margin: 0;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--ink);
}

.muted {
  margin: 0;
  font-size: 11px;
  color: var(--ink-3);
}

/* Channel table */
.scroll {
  overflow-x: auto;
}

table {
  width: 100%;
  border-collapse: collapse;
  min-width: 420px;
}

th {
  text-align: left;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: var(--ink-3);
  padding: 10px 8px;
  border-bottom: 1px solid var(--line);
}

td {
  font-size: 12.5px;
  padding: 11px 8px;
  border-bottom: 1px solid var(--line);
  color: var(--ink);
  vertical-align: middle;
}

tbody tr:last-child td {
  border-bottom: none;
}

tbody tr:hover {
  background: var(--soft-2);
}

.num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

td.strong {
  font-weight: 600;
}

td.muted {
  color: var(--ink-2);
}

.channel {
  display: flex;
  align-items: center;
  gap: 8px;
  white-space: nowrap;
  font-weight: 500;
}

.channel small {
  display: block;
  font-size: 10px;
  color: var(--ink-3);
  font-weight: 400;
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

/* Toast */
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
