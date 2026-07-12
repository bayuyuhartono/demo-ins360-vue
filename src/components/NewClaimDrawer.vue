<script setup lang="ts">
import { ref } from 'vue'
import { checkWarranty, createClaim, formatDemoDate, WARRANTY_DAYS, type Claim, type WarrantyInfo } from '../data/claims'
import { t } from '../i18n'

defineProps<{ open: boolean }>()
const emit = defineEmits<{ (e: 'close'): void; (e: 'created', claim: Claim): void }>()

const imei = ref('')
const checked = ref(false)
const found = ref<WarrantyInfo | null>(null)
const phone = ref('')
const defect = ref('')

function runCheck() {
  if (!imei.value.trim()) return
  found.value = checkWarranty(imei.value)
  checked.value = true
}

function reset() {
  imei.value = ''
  checked.value = false
  found.value = null
  phone.value = ''
  defect.value = ''
}

function submit() {
  if (!found.value || !phone.value.trim() || !defect.value.trim()) return
  const claim = createClaim({ imei: found.value.imei, phone: phone.value, defect: defect.value })
  if (!claim) return
  emit('created', claim)
  reset()
}

function close() {
  reset()
  emit('close')
}
</script>

<template>
  <Teleport to="body">
    <Transition name="drawer">
      <div v-if="open" class="overlay" @click.self="close">
        <aside class="drawer" role="dialog" aria-modal="true" :aria-label="t('nc.title')">
          <header>
            <div>
              <p class="title">{{ t('nc.title') }}</p>
              <p class="sub">{{ t('nc.sub') }}</p>
            </div>
            <button class="close" aria-label="Close" @click="close">✕</button>
          </header>

          <div class="body">
            <section>
              <h4>{{ t('nc.imeiLabel') }}</h4>
              <div class="check-row">
                <input
                  v-model="imei"
                  :placeholder="t('sc.placeholder')"
                  class="mono"
                  @keyup.enter="runCheck"
                />
                <button class="ghost" @click="runCheck">{{ t('sc.check') }}</button>
              </div>

              <div v-if="checked && found" class="result found">
                <p class="strong">{{ t('nc.verified') }} — {{ found.product }}</p>
                <p class="muted">
                  {{ t('sc.soldVia') }} {{ found.channel }} · {{ found.customer }} ·
                  {{ t('sc.saleDate') }} {{ found.saleDate.split(',')[0] }}
                </p>
                <div class="meter">
                  <div class="meter-fill" :style="{ width: (found.remainingDays / WARRANTY_DAYS) * 100 + '%' }"></div>
                </div>
                <p class="muted">
                  {{ t('sc.remainingDays', { d: found.remainingDays, total: WARRANTY_DAYS }) }} ·
                  {{ t('sc.activeUntil', { date: formatDemoDate(found.endDate) }) }}
                </p>
              </div>
              <div v-else-if="checked" class="result not-found">
                <p>{{ t('sc.notFound') }}</p>
              </div>
            </section>

            <template v-if="found">
              <section>
                <h4>{{ t('nc.phone') }}</h4>
                <input v-model="phone" class="text-input" :placeholder="t('nc.phonePlaceholder')" />
              </section>

              <section>
                <h4>{{ t('nc.defect') }}</h4>
                <textarea v-model="defect" :placeholder="t('nc.defectPlaceholder')" rows="3"></textarea>
              </section>
            </template>
          </div>

          <footer>
            <p v-if="!found" class="hint">{{ t('nc.needImeiFirst') }}</p>
            <button class="cta" :disabled="!found || !phone.trim() || !defect.trim()" @click="submit">
              {{ t('nc.create') }}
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
  width: 410px;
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
  gap: 8px;
  padding: 18px 20px;
  border-bottom: 1px solid var(--line);
}

header > div {
  flex: 1;
}

.title {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
  color: var(--ink);
}

.sub {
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

.check-row {
  display: flex;
  gap: 8px;
}

.check-row input {
  flex: 1;
}

input,
.text-input,
textarea {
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

input:focus,
.text-input:focus,
textarea:focus {
  outline: 2px solid var(--soft);
  border-color: var(--chart);
}

.mono {
  font-variant-numeric: tabular-nums;
}

.ghost {
  border: 1px solid var(--line);
  background: var(--card);
  color: var(--ink-2);
  font-family: var(--font);
  font-size: 12px;
  font-weight: 600;
  border-radius: 8px;
  padding: 9px 16px;
  flex-shrink: 0;
}

.ghost:hover {
  background: var(--bg);
}

.result {
  margin-top: 12px;
  border-radius: 10px;
  padding: 12px 14px;
}

.result.found {
  background: var(--status-good-bg);
}

.result.not-found {
  background: var(--status-bad-bg);
}

.result.not-found p {
  margin: 0;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--status-bad);
}

.strong {
  margin: 0;
  font-size: 13px;
  font-weight: 700;
  color: var(--ink);
}

.muted {
  margin: 3px 0 0;
  font-size: 11.5px;
  color: var(--ink-2);
}

.meter {
  height: 7px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.7);
  overflow: hidden;
  margin-top: 8px;
}

.meter-fill {
  height: 100%;
  background: var(--status-good);
  border-radius: 999px;
}

footer {
  padding: 14px 20px;
  border-top: 1px solid var(--line);
}

.hint {
  margin: 0 0 8px;
  font-size: 12px;
  color: var(--ink-3);
}

.cta {
  width: 100%;
  border: none;
  border-radius: 8px;
  background: var(--accent);
  color: var(--ink);
  font-family: var(--font);
  font-size: 13px;
  font-weight: 700;
  padding: 12px;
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
</style>
