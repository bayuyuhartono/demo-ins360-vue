<script setup lang="ts">
import { ref } from 'vue'
import AppSidebar from './components/AppSidebar.vue'
import StatCard from './components/StatCard.vue'
import OrdersChart from './components/OrdersChart.vue'
import ChannelBars from './components/ChannelBars.vue'
import OrdersTable from './components/OrdersTable.vue'
import PesananPage from './components/PesananPage.vue'
import PenerimaanPage from './components/PenerimaanPage.vue'
import ProdukPage from './components/ProdukPage.vue'
import InventoriPage from './components/InventoriPage.vue'
import LaporanPage from './components/LaporanPage.vue'
import { dailyOrders, needsAction } from './data/orders'

const active = ref('Dashboard')
const trend = dailyOrders.slice(-12).map((d) => d.value)

const subtitles: Record<string, string> = {
  Dashboard: 'Ringkasan pesanan dari semua channel penjualan',
  Pesanan: 'Kelola dan proses pesanan dari semua channel di satu tempat',
  Penerimaan: 'Barang masuk dari importir — DO, QC Engine, dan registrasi IMEI',
  Produk: 'Katalog produk dan status listing di setiap channel',
  Inventori: 'Pantau stok di semua gudang, alokasi, dan peringatan stok menipis',
  Laporan: 'Analisis penjualan, produk terlaris, dan performa setiap channel',
}
</script>

<template>
  <div class="layout">
    <AppSidebar :active="active" @navigate="active = $event" />

    <main>
      <header class="topbar">
        <div>
          <h1>{{ active === 'Dashboard' ? 'Order Dashboard' : active }}</h1>
          <p class="crumb">{{ subtitles[active] ?? 'Fitur dalam pengembangan' }}</p>
        </div>
        <div class="top-actions">
          <span class="sync">
            <span class="dot" aria-hidden="true"></span>
            Sinkron terakhir: 2 menit lalu
          </span>
          <button class="cta">Sinkronkan Sekarang</button>
        </div>
      </header>

      <template v-if="active === 'Dashboard'">
        <section class="stats">
          <StatCard label="Pesanan hari ini" value="248" :delta="5.1" :trend="trend" />
          <StatCard label="Omzet hari ini" value="Rp42,7 jt" :delta="8.4" :trend="trend" />
          <StatCard label="Perlu diproses" :value="String(needsAction)" :delta="-12" delta-label="vs kemarin" up-is-bad />
          <StatCard label="Hampir telat kirim" value="3" :delta="2" delta-label="vs kemarin" up-is-bad />
        </section>

        <section class="charts">
          <OrdersChart />
          <ChannelBars />
        </section>

        <OrdersTable @view-all="active = 'Pesanan'" />
      </template>

      <PesananPage v-else-if="active === 'Pesanan'" />

      <PenerimaanPage v-else-if="active === 'Penerimaan'" />

      <ProdukPage v-else-if="active === 'Produk'" />

      <InventoriPage v-else-if="active === 'Inventori'" />

      <LaporanPage v-else-if="active === 'Laporan'" />

      <div v-else class="card placeholder">
        <p class="ph-title">{{ active }}</p>
        <p class="ph-sub">Fitur ini akan tersedia di fase berikutnya.</p>
      </div>
    </main>
  </div>
</template>

<style scoped>
.layout {
  display: flex;
  min-height: 100svh;
}

main {
  flex: 1;
  min-width: 0;
  padding: 24px 28px 40px;
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

h1 {
  font-size: 21px;
  font-weight: 700;
}

.crumb {
  margin: 2px 0 0;
  font-size: 12.5px;
  color: var(--ink-2);
}

.top-actions {
  display: flex;
  align-items: center;
  gap: 14px;
}

.sync {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: var(--ink-2);
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--status-good);
}

.cta {
  border: none;
  border-radius: 8px;
  background: var(--accent);
  color: var(--ink);
  font-size: 12.5px;
  font-weight: 700;
  padding: 9px 16px;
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

.charts {
  display: grid;
  grid-template-columns: minmax(0, 1.9fr) minmax(300px, 1fr);
  gap: 16px;
  align-items: stretch;
}

.placeholder {
  padding: 64px 24px;
  text-align: center;
}

.ph-title {
  margin: 0;
  font-size: 18px;
  font-weight: 600;
}

.ph-sub {
  margin: 6px 0 0;
  font-size: 13px;
  color: var(--ink-3);
}

@media (max-width: 1180px) {
  .charts {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 900px) {
  .stats {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
