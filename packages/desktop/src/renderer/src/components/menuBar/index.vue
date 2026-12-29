<template>
  <nav
    v-if="visible"
    ref="barRef"
    class="studio-menubar"
    role="menubar"
    aria-label="Application Menu"
  >
    <div
      v-for="(top, idx) in menuItems"
      :key="top.label + '-' + idx"
      class="menubar-entry"
      :class="{ active: activeIndex === idx }"
    >
      <button
        type="button"
        class="menubar-trigger"
        role="menuitem"
        :aria-expanded="activeIndex === idx"
        @mousedown.prevent="toggleMenu(idx)"
        @mouseenter="onTriggerEnter(idx)"
      >
        {{ top.label }}
      </button>

      <menu-dropdown
        v-if="activeIndex === idx && top.submenu && top.submenu.length > 0"
        :items="top.submenu"
        @trigger="handleTrigger"
      />
    </div>
  </nav>
</template>

<script setup lang="ts">
import { computed, ref, onMounted, onUnmounted } from 'vue'
import { storeToRefs } from 'pinia'
import { usePreferencesStore } from '@/store/preferences'
import { isMac } from '@/util'
import type { SerializedMenuItem } from '@shared/types/ipc'
import MenuDropdown from './menuDropdown.vue'

const preferencesStore = usePreferencesStore()
const { titleBarStyle } = storeToRefs(preferencesStore)

const visible = computed(() => !isMac && titleBarStyle.value === 'native')
const menuItems = ref<SerializedMenuItem[]>([])
const activeIndex = ref<number | null>(null)
const barRef = ref<HTMLElement | null>(null)

let removeMenuListener: (() => void) | null = null
let toggleSeq = 0

const refreshMenu = async (): Promise<void> => {
  if (!visible.value) return
  try {
    menuItems.value = await window.electron.ipcRenderer.invoke('mt::menu::get-window-menu')
  } catch {
    // Ignore transient reload races
  }
}

const toggleMenu = async (idx: number): Promise<void> => {
  if (activeIndex.value === idx) {
    toggleSeq++
    activeIndex.value = null
    return
  }
  const seq = ++toggleSeq
  await refreshMenu()
  if (seq !== toggleSeq) return
  activeIndex.value = idx < menuItems.value.length ? idx : null
}

const onTriggerEnter = (idx: number): void => {
  if (activeIndex.value !== null && activeIndex.value !== idx) {
    activeIndex.value = idx
  }
}

const handleTrigger = (path: number[]): void => {
  toggleSeq++
  activeIndex.value = null
  window.electron.ipcRenderer.send('mt::menu::trigger-item', Array.from(path))
}

const onGlobalMouseDown = (event: MouseEvent): void => {
  if (activeIndex.value === null) return
  const target = event.target as Node | null
  if (barRef.value && target && barRef.value.contains(target)) return
  toggleSeq++
  activeIndex.value = null
}

const onGlobalKeyDown = (event: KeyboardEvent): void => {
  if (event.key === 'Escape' && activeIndex.value !== null) {
    event.preventDefault()
    toggleSeq++
    activeIndex.value = null
  }
}

const onWindowBlur = (): void => {
  toggleSeq++
  activeIndex.value = null
}

onMounted(() => {
  void refreshMenu()
  removeMenuListener = window.electron.ipcRenderer.on('mt::menu::updated', () => {
    void refreshMenu()
  })
  window.addEventListener('mousedown', onGlobalMouseDown, true)
  window.addEventListener('keydown', onGlobalKeyDown, true)
  window.addEventListener('blur', onWindowBlur)
})

onUnmounted(() => {
  removeMenuListener?.()
  window.removeEventListener('mousedown', onGlobalMouseDown, true)
  window.removeEventListener('keydown', onGlobalKeyDown, true)
  window.removeEventListener('blur', onWindowBlur)
})
</script>

<style scoped>
.studio-menubar {
  position: relative;
  z-index: 1500;
  display: flex;
  align-items: center;
  flex-shrink: 0;
  height: 23px;
  padding: 0 4px;
  gap: 0;
  background: var(--editorBgColor, #ffffff);
  border-bottom: none;
  color: var(--editorColor, #333333);
  font-size: 12px;
  user-select: none;
  box-sizing: border-box;
}

.menubar-entry {
  position: relative;
  height: 100%;
  display: flex;
  align-items: center;
}

.menubar-trigger {
  appearance: none;
  border: none;
  background: transparent;
  color: inherit;
  font: inherit;
  height: 20px;
  padding: 0 7px;
  border-radius: 3px;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  line-height: 1;
  transition: background-color 0.08s ease;
}

.menubar-trigger:hover,
.menubar-entry.active > .menubar-trigger {
  background: var(--floatHoverColor, rgba(0, 0, 0, 0.07));
}
</style>
