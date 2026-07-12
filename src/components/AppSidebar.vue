<script setup lang="ts">
import logo from '../../assets/instalogo.svg'
import { needsAction } from '../data/orders'
import { pendingQC } from '../data/penerimaan'
import { claimsInProcess } from '../data/claims'
import { packingQueue } from '../data/packing'
import { t } from '../i18n'

defineProps<{ active: string }>()
const emit = defineEmits<{ (e: 'navigate', item: string): void }>()

const menu = [
  {
    section: 'navsec.main',
    items: [
      { key: 'dashboard', icon: 'M3 13h8V3H3v10Zm0 8h8v-6H3v6Zm10 0h8V11h-8v10Zm0-18v6h8V3h-8Z' },
      { key: 'orders', icon: 'M7 4h10l3 5v10a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V9l3-5Zm.6 2L6 8.5h12L16.4 6H7.6ZM9 12a3 3 0 0 0 6 0h-2a1 1 0 0 1-2 0H9Z' },
      { key: 'packing', icon: 'M4 4h16v6H4V4Zm1 8h14v8H5v-8Zm3 2v2h8v-2H8Z' },
      { key: 'receiving', icon: 'M13 3v8.6l3.3-3.3 1.4 1.4-5.7 5.7-5.7-5.7 1.4-1.4L11 11.6V3h2ZM4 15h2v4h12v-4h2v6H4v-6Z' },
      { key: 'products', icon: 'M12 2 3 6.5v11L12 22l9-4.5v-11L12 2Zm0 2.2 6.5 3.2L12 10.7 5.5 7.4 12 4.2ZM5 9.1l6 3v6.9l-6-3V9.1Zm8 9.9v-6.9l6-3V16l-6 3Z' },
      { key: 'inventory', icon: 'M4 4h16v4H4V4Zm0 6h16v4H4v-4Zm0 6h16v4H4v-4Z' },
    ],
  },
  {
    section: 'navsec.service',
    items: [
      { key: 'service', icon: 'M22.7 19 13.6 9.9c.9-2.3.4-5-1.5-6.9-2-2-5-2.4-7.4-1.3L9 6l-3 3-4.3-4.3c-1.2 2.4-.7 5.4 1.3 7.4 1.9 1.9 4.6 2.4 6.9 1.5l9.1 9.1c.4.4 1 .4 1.4 0l2.3-2.3c.5-.4.5-1.1 0-1.4Z' },
    ],
  },
  {
    section: 'navsec.analytics',
    items: [
      { key: 'reports', icon: 'M5 21V9h3v12H5Zm5.5 0V3h3v18h-3ZM16 21v-8h3v8h-3Z' },
      { key: 'customers', icon: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0 2c-4 0-8 2-8 5v2h16v-2c0-3-4-5-8-5Z' },
    ],
  },
  {
    section: 'navsec.other',
    items: [
      { key: 'integrations', icon: 'M10 3H4a1 1 0 0 0-1 1v6h2V5h5V3Zm4 0h6a1 1 0 0 1 1 1v6h-2V5h-5V3ZM3 14v6a1 1 0 0 0 1 1h6v-2H5v-5H3Zm18 0v6a1 1 0 0 1-1 1h-6v-2h5v-5h2Z' },
      { key: 'settings', icon: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm8.9 4a7 7 0 0 0-.1-1.2l2-1.5-2-3.5-2.4 1a7 7 0 0 0-2-1.2L16 3h-4l-.4 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.5 2 1.5A7 7 0 0 0 7.1 12c0 .4 0 .8.1 1.2l-2 1.5 2 3.5 2.4-1a7 7 0 0 0 2 1.2L12 21h4l.4-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.5-2-1.5c.07-.4.1-.8.1-1.2Z' },
    ],
  },
]
</script>

<template>
  <aside class="sidebar">
    <div class="logo-wrap">
      <img :src="logo" alt="Insta" class="logo" />
    </div>

    <nav>
      <div v-for="group in menu" :key="group.section" class="group">
        <p class="section">{{ t(group.section) }}</p>
        <button
          v-for="item in group.items"
          :key="item.key"
          class="item"
          :class="{ active: item.key === active }"
          @click="emit('navigate', item.key)"
        >
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path :d="item.icon" fill="currentColor" />
          </svg>
          <span>{{ t('nav.' + item.key) }}</span>
          <span v-if="item.key === 'orders'" class="badge">{{ needsAction }}</span>
          <span v-if="item.key === 'packing'" class="badge">{{ packingQueue.length }}</span>
          <span v-if="item.key === 'receiving'" class="badge">{{ pendingQC }}</span>
          <span v-if="item.key === 'service'" class="badge">{{ claimsInProcess }}</span>
        </button>
      </div>
    </nav>

    <div class="user">
      <div class="avatar">BP</div>
      <div>
        <p class="name">Bambang Prasetyo</p>
        <p class="role">Admin</p>
      </div>
    </div>
  </aside>
</template>

<style scoped>
.sidebar {
  width: 232px;
  flex-shrink: 0;
  background: var(--ink);
  color: #c8cdd3;
  display: flex;
  flex-direction: column;
  position: sticky;
  top: 0;
  height: 100svh;
}

.logo-wrap {
  padding: 22px 20px 18px;
}

.logo {
  height: 20px;
  filter: invert(1);
}

nav {
  flex: 1;
  padding: 0 12px;
  overflow-y: auto;
}

.group {
  margin-bottom: 18px;
}

.section {
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: #78828d;
  margin: 0 0 6px;
  padding: 0 10px;
}

.item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 9px 10px;
  border: none;
  border-radius: 8px;
  background: transparent;
  color: #c8cdd3;
  font-size: 13px;
  font-weight: 500;
  text-align: left;
  margin-bottom: 2px;
  transition: background 0.15s, color 0.15s;
}

.item:hover {
  background: rgba(255, 255, 255, 0.06);
  color: #fff;
}

.item.active {
  background: rgba(255, 242, 0, 0.1);
  color: var(--accent);
  box-shadow: inset 3px 0 0 var(--accent);
}

.item span {
  flex: 1;
}

.badge {
  flex: 0 0 auto !important;
  background: var(--accent);
  color: var(--ink);
  font-size: 10px;
  font-weight: 700;
  border-radius: 999px;
  padding: 1px 7px;
}

.user {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 20px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

.avatar {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: var(--soft);
  color: var(--ink);
  font-size: 12px;
  font-weight: 700;
  display: grid;
  place-items: center;
}

.user p {
  margin: 0;
}

.name {
  font-size: 12px;
  font-weight: 600;
  color: #fff;
}

.role {
  font-size: 11px;
  color: #78828d;
}
</style>
