<script setup lang="ts">
import { computed, ref } from 'vue'
import { channelInitials, type Channel } from '../data/orders'
import { createProduct, skuExists, type Product, type ProductCategory, type ProductStatus } from '../data/products'
import { t } from '../i18n'

const emit = defineEmits<{ (e: 'back'): void; (e: 'created', product: Product): void }>()

const categories: ProductCategory[] = ['Kamera', 'Aksesori', 'Proteksi', 'Daya', 'Mounting']
const statuses: ProductStatus[] = ['Aktif', 'Nonaktif', 'Draf']
const allChannels: Channel[] = [
  'Shopee',
  'Tokopedia',
  'TikTok Shop',
  'Webstore',
  'Sales',
  'Konsinyasi',
  'Authorized Dealer',
]

const name = ref('')
const sku = ref('')
const thumb = ref('')
const category = ref<ProductCategory | ''>('')
const price = ref<number | null>(null)
const minStock = ref<number | null>(10)
const jktStock = ref<number | null>(0)
const sbyStock = ref<number | null>(0)
const status = ref<ProductStatus>('Draf')
const channels = ref<Channel[]>([])

const skuTaken = computed(() => sku.value.trim().length > 0 && skuExists(sku.value))

const canSubmit = computed(
  () =>
    name.value.trim().length > 0 &&
    sku.value.trim().length > 0 &&
    !skuTaken.value &&
    thumb.value.trim().length > 0 &&
    category.value !== '' &&
    (price.value ?? 0) > 0,
)

function toggleChannel(c: Channel) {
  const i = channels.value.indexOf(c)
  if (i >= 0) channels.value.splice(i, 1)
  else channels.value.push(c)
}

function submit() {
  if (!canSubmit.value || category.value === '') return
  const product = createProduct({
    name: name.value,
    sku: sku.value,
    thumb: thumb.value,
    category: category.value,
    price: price.value ?? 0,
    minStock: minStock.value ?? 0,
    status: status.value,
    channels: channels.value,
    jktStock: jktStock.value ?? 0,
    sbyStock: sbyStock.value ?? 0,
  })
  emit('created', product)
}
</script>

<template>
  <div class="page">
    <div class="card head">
      <button class="ghost" @click="emit('back')">{{ t('ap.back') }}</button>
      <div class="head-info">
        <h3>{{ t('ap.title') }}</h3>
        <p class="sub">{{ t('ap.sub') }}</p>
      </div>
    </div>

    <div class="card section">
      <h4>{{ t('ap.basicInfo') }}</h4>
      <div class="grid-4">
        <div class="field wide">
          <label>{{ t('ap.name') }}</label>
          <input v-model="name" :placeholder="t('ap.namePlaceholder')" />
        </div>
        <div class="field">
          <label>{{ t('ap.category') }}</label>
          <select v-model="category">
            <option value="" disabled>{{ t('ap.chooseCategory') }}</option>
            <option v-for="c in categories" :key="c" :value="c">{{ t('cat.' + c) }}</option>
          </select>
        </div>
        <div class="field">
          <label>{{ t('ap.sku') }}</label>
          <input v-model="sku" class="mono" :placeholder="t('ap.skuPlaceholder')" />
          <p v-if="skuTaken" class="field-error">{{ t('ap.skuTaken') }}</p>
        </div>
        <div class="field">
          <label>{{ t('ap.thumb') }}</label>
          <input v-model="thumb" class="mono" maxlength="3" :placeholder="t('ap.thumbPlaceholder')" />
        </div>
      </div>
    </div>

    <div class="card section">
      <h4>{{ t('ap.pricing') }}</h4>
      <div class="grid-4">
        <div class="field">
          <label>{{ t('ap.price') }}</label>
          <input v-model.number="price" type="number" min="0" step="1000" placeholder="0" />
        </div>
        <div class="field">
          <label>{{ t('ap.minStock') }}</label>
          <input v-model.number="minStock" type="number" min="0" placeholder="0" />
        </div>
        <div class="field">
          <label>{{ t('wh.jkt') }} — {{ t('ap.initialStock') }}</label>
          <input v-model.number="jktStock" type="number" min="0" placeholder="0" />
        </div>
        <div class="field">
          <label>{{ t('wh.sby') }} — {{ t('ap.initialStock') }}</label>
          <input v-model.number="sbyStock" type="number" min="0" placeholder="0" />
        </div>
      </div>
    </div>

    <div class="card section">
      <h4>{{ t('ap.status') }}</h4>
      <div class="chips">
        <button
          v-for="s in statuses"
          :key="s"
          class="chip-btn"
          :class="{ on: status === s }"
          @click="status = s"
        >
          {{ t('pstatus.' + s) }}
        </button>
      </div>

      <h4 class="channels-h">{{ t('ap.channels') }}</h4>
      <div class="chips">
        <button
          v-for="c in allChannels"
          :key="c"
          class="chip-btn"
          :class="{ on: channels.includes(c) }"
          @click="toggleChannel(c)"
        >
          <span class="mini-chip" aria-hidden="true">{{ channelInitials[c] }}</span>
          {{ c }}
        </button>
      </div>
    </div>

    <div class="card actions">
      <p v-if="!canSubmit" class="hint">{{ t('ap.needRequired') }}</p>
      <button class="cta" :disabled="!canSubmit" @click="submit">{{ t('ap.create') }}</button>
    </div>
  </div>
</template>

<style scoped>
.page {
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

.sub {
  margin: 2px 0 0;
  font-size: 12px;
  color: var(--ink-3);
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

.section {
  padding: 18px 20px;
}

h4 {
  margin: 0 0 12px;
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--ink-3);
}

.channels-h {
  margin-top: 18px;
}

.grid-4 {
  display: grid;
  grid-template-columns: 2fr 1fr 1fr 1fr;
  gap: 14px;
}

@media (max-width: 900px) {
  .grid-4 {
    grid-template-columns: 1fr 1fr;
  }
  .field.wide {
    grid-column: 1 / -1;
  }
}

@media (max-width: 560px) {
  .grid-4 {
    grid-template-columns: 1fr;
  }
}

.field {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.field label {
  font-size: 11.5px;
  font-weight: 500;
  color: var(--ink-2);
}

.field input,
.field select {
  width: 100%;
  box-sizing: border-box;
  font-family: var(--font);
  font-size: 12.5px;
  color: var(--ink);
  border: 1px solid var(--line);
  border-radius: 8px;
  padding: 9px 12px;
  background: var(--card);
}

.field input:focus,
.field select:focus {
  outline: 2px solid var(--soft);
  border-color: var(--chart);
}

.mono {
  font-variant-numeric: tabular-nums;
}

.field-error {
  margin: 0;
  font-size: 11px;
  color: var(--status-bad);
}

.chips {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.chip-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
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

.mini-chip {
  width: 16px;
  height: 16px;
  border-radius: 4px;
  background: var(--soft);
  color: var(--ink);
  font-size: 8px;
  font-weight: 700;
  display: grid;
  place-items: center;
}

.chip-btn.on .mini-chip {
  background: rgba(255, 255, 255, 0.25);
  color: #fff;
}

.actions {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px 20px;
}

.hint {
  margin: 0;
  font-size: 12px;
  color: var(--ink-3);
  flex: 1;
}

.cta {
  border: none;
  border-radius: 10px;
  background: var(--accent);
  color: var(--ink);
  font-family: var(--font);
  font-size: 13px;
  font-weight: 700;
  padding: 12px 24px;
  transition: filter 0.15s;
  flex-shrink: 0;
}

.cta:hover {
  filter: brightness(0.95);
}

.cta:disabled {
  opacity: 0.45;
  cursor: default;
  filter: none;
}
</style>
