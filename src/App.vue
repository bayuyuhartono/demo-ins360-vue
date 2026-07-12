<script setup lang="ts">
import { ref } from 'vue'
import AppSidebar from './components/AppSidebar.vue'
import StatCard from './components/StatCard.vue'
import OrdersChart from './components/OrdersChart.vue'
import ChannelBars from './components/ChannelBars.vue'
import OrdersTable from './components/OrdersTable.vue'
import PesananPage from './components/PesananPage.vue'
import PackingPage from './components/PackingPage.vue'
import PenerimaanPage from './components/PenerimaanPage.vue'
import ProdukPage from './components/ProdukPage.vue'
import InventoriPage from './components/InventoriPage.vue'
import LaporanPage from './components/LaporanPage.vue'
import ServiceCenterPage from './components/ServiceCenterPage.vue'
import { dailyOrders, needsAction, formatCompactRupiah } from './data/orders'
import { t, locale, fmtN } from './i18n'

const active = ref('dashboard')
const trend = dailyOrders.slice(-12).map((d) => d.value)

const builtPages = new Set(['dashboard', 'orders', 'packing', 'receiving', 'products', 'inventory', 'reports', 'service'])
</script>

<template>
  <div class="layout">
    <AppSidebar :active="active" @navigate="active = $event" />

    <main>
      <header class="topbar">
        <div>
          <h1>{{ active === 'dashboard' ? t('title.dashboard') : t('nav.' + active) }}</h1>
          <p class="crumb">{{ builtPages.has(active) ? t('subtitle.' + active) : t('subtitle.wip') }}</p>
        </div>
        <div class="top-actions">
          <div class="lang" role="group" aria-label="Language">
            <button :class="{ on: locale === 'en' }" @click="locale = 'en'">EN</button>
            <button :class="{ on: locale === 'id' }" @click="locale = 'id'">ID</button>
          </div>
          <span class="sync">
            <span class="dot" aria-hidden="true"></span>
            {{ t('topbar.lastSync') }}
          </span>
          <button class="cta">{{ t('topbar.syncNow') }}</button>
        </div>
      </header>

      <template v-if="active === 'dashboard'">
        <section class="stats">
          <StatCard :label="t('stat.ordersToday')" :value="fmtN(248)" :delta="5.1" :trend="trend" />
          <StatCard :label="t('stat.revenueToday')" :value="formatCompactRupiah(42_700_000)" :delta="8.4" :trend="trend" />
          <StatCard :label="t('stat.needsAction')" :value="String(needsAction)" :delta="-12" up-is-bad />
          <StatCard :label="t('stat.almostLate')" value="3" :delta="2" up-is-bad />
        </section>

        <section class="charts">
          <OrdersChart />
          <ChannelBars />
        </section>

        <OrdersTable @view-all="active = 'orders'" />
      </template>

      <PesananPage v-else-if="active === 'orders'" />

      <PackingPage v-else-if="active === 'packing'" />

      <PenerimaanPage v-else-if="active === 'receiving'" />

      <ProdukPage v-else-if="active === 'products'" />

      <InventoriPage v-else-if="active === 'inventory'" />

      <LaporanPage v-else-if="active === 'reports'" />

      <ServiceCenterPage v-else-if="active === 'service'" />

      <div v-else class="card placeholder">
        <p class="ph-title">{{ t('nav.' + active) }}</p>
        <p class="ph-sub">{{ t('wip.body') }}</p>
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

.lang {
  display: flex;
  gap: 2px;
  background: var(--card);
  border: 1px solid var(--line);
  border-radius: 8px;
  padding: 2px;
}

.lang button {
  border: none;
  background: transparent;
  font-size: 11px;
  font-weight: 700;
  color: var(--ink-3);
  padding: 5px 9px;
  border-radius: 6px;
}

.lang button.on {
  background: var(--ink);
  color: #fff;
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
