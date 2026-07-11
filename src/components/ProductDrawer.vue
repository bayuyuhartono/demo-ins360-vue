<script setup lang="ts">
import { computed } from 'vue'
import { channelInitials, formatRupiah, type Channel } from '../data/orders'
import {
  stockState,
  available,
  type Product,
  type ProductStatus,
  type StockState,
  type WarehouseKey,
} from '../data/products'
import { t } from '../i18n'

const props = defineProps<{ product: Product | null }>()

const warehouseRows = computed(() => {
  const p = props.product
  if (!p) return []
  return (Object.keys(p.warehouses) as WarehouseKey[]).map((key) => ({
    key,
    ...p.warehouses[key]!,
  }))
})
const emit = defineEmits<{ (e: 'close'): void; (e: 'action', message: string): void }>()

const statusClass: Record<ProductStatus, string> = {
  Aktif: 'good',
  Nonaktif: 'neutral',
  Draf: 'warn',
}

const stockClass: Record<StockState, string> = {
  Aman: 'good',
  Menipis: 'warn',
  Habis: 'bad',
}

const allChannels: Channel[] = [
  'Shopee',
  'Tokopedia',
  'TikTok Shop',
  'Webstore',
  'Sales',
  'Konsinyasi',
  'Authorized Dealer',
]
</script>

<template>
  <Teleport to="body">
    <Transition name="drawer">
      <div v-if="product" class="overlay" @click.self="emit('close')">
        <aside class="drawer" role="dialog" aria-modal="true" :aria-label="`Detail produk ${product.name}`">
          <header>
            <div class="thumb" aria-hidden="true">{{ product.thumb }}</div>
            <div class="title">
              <p class="name">{{ product.name }}</p>
              <p class="sku">{{ product.sku }} · {{ t('cat.' + product.category) }}</p>
            </div>
            <button class="close" aria-label="Close" @click="emit('close')">✕</button>
          </header>

          <div class="body">
            <section class="two-col">
              <div>
                <h4>{{ t('pd.price') }}</h4>
                <p class="price">{{ formatRupiah(product.price) }}</p>
              </div>
              <div>
                <h4>{{ t('pd.status') }}</h4>
                <span class="pill" :class="statusClass[product.status]">{{ t('pstatus.' + product.status) }}</span>
              </div>
            </section>

            <section>
              <h4>{{ t('pd.stockPerWh') }}</h4>
              <div v-for="row in warehouseRows" :key="row.key" class="wh-row">
                <p class="strong">{{ t('wh.' + row.key) }}</p>
                <p class="muted">{{ row.key === 'rej' ? t('pd.nonSale') : t('pd.allocated', { n: row.allocated }) }}</p>
                <p class="wh-stock" :class="{ rej: row.key === 'rej' }">{{ row.stock }}</p>
              </div>
              <div class="wh-row total">
                <p class="strong">{{ t('pd.sellable') }}</p>
                <span class="pill" :class="stockClass[stockState(product)]">{{ t('sstate.' + stockState(product)) }}</span>
                <p class="wh-stock">{{ available(product) }}</p>
              </div>
            </section>

            <section>
              <h4>{{ t('pd.listing') }}</h4>
              <div v-for="c in allChannels" :key="c" class="listing">
                <span class="chip" aria-hidden="true">{{ channelInitials[c] }}</span>
                <p class="strong">{{ c }}</p>
                <span v-if="product.channels.includes(c)" class="pill good">{{ t('pd.synced') }}</span>
                <span v-else class="pill muted-pill">{{ t('products.notListed') }}</span>
              </div>
            </section>
          </div>

          <footer>
            <button class="ghost" @click="emit('action', t('pd.msgAdjust', { sku: product.sku }))">
              {{ t('pd.adjust') }}
            </button>
            <button class="cta" @click="emit('action', t('pd.msgSaved', { name: product.name }))">
              {{ t('pd.edit') }}
            </button>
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
  gap: 12px;
  padding: 18px 20px;
  border-bottom: 1px solid var(--line);
}

.thumb {
  width: 44px;
  height: 44px;
  flex-shrink: 0;
  border-radius: 10px;
  background: var(--soft);
  color: var(--ink);
  font-size: 13px;
  font-weight: 700;
  display: grid;
  place-items: center;
}

.title {
  flex: 1;
  min-width: 0;
}

.name {
  margin: 0;
  font-size: 13.5px;
  font-weight: 700;
  color: var(--ink);
}

.sku {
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
  flex-shrink: 0;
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

.two-col {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.price {
  margin: 0;
  font-size: 17px;
  font-weight: 700;
  color: var(--ink);
}

.strong {
  margin: 0;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--ink);
}

.muted {
  margin: 0;
  font-size: 11.5px;
  color: var(--ink-3);
}

.wh-row {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 0;
}

.wh-row .strong {
  flex: 1;
}

.wh-stock {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
  color: var(--ink);
  min-width: 36px;
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.wh-row.total {
  border-top: 1px dashed var(--line);
  margin-top: 4px;
}

.wh-stock.rej {
  color: var(--status-bad);
}

.listing {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 7px 0;
}

.listing .strong {
  flex: 1;
}

.chip {
  width: 26px;
  height: 26px;
  flex-shrink: 0;
  border-radius: 7px;
  background: var(--soft);
  color: var(--ink);
  font-size: 10px;
  font-weight: 700;
  display: grid;
  place-items: center;
}

footer {
  display: flex;
  gap: 10px;
  padding: 14px 20px;
  border-top: 1px solid var(--line);
}

.ghost {
  flex: 1;
  border: 1px solid var(--line);
  border-radius: 8px;
  background: var(--card);
  color: var(--ink);
  font-family: var(--font);
  font-size: 12.5px;
  font-weight: 600;
  padding: 12px;
}

.ghost:hover {
  background: var(--bg);
}

.cta {
  flex: 1;
  border: none;
  border-radius: 8px;
  background: var(--accent);
  color: var(--ink);
  font-family: var(--font);
  font-size: 12.5px;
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

.pill.good { color: var(--status-good); background: var(--status-good-bg); }
.pill.warn { color: var(--status-warn); background: var(--status-warn-bg); }
.pill.neutral { color: var(--status-neutral); background: var(--status-neutral-bg); }
.pill.bad { color: var(--status-bad); background: var(--status-bad-bg); }
.pill.muted-pill { color: var(--ink-3); background: var(--bg); }
</style>
