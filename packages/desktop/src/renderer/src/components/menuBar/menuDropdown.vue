<template>
  <ul
    ref="listRef"
    class="typora-menu-popup"
    :class="{ 'has-check-col': useLeftCheckCol, 'is-submenu': isSubmenu }"
    role="menu"
    @mousedown.stop
  >
    <template
      v-for="(item, idx) in items"
      :key="item.path.join('-') + '-' + idx"
    >
      <li
        v-if="item.type === 'separator'"
        class="typora-menu-sep"
        role="separator"
      />
      <li
        v-else
        class="typora-menu-item"
        :class="{
          disabled: !item.enabled,
          'has-sub': hasSubmenu(item),
          open: openSubIndex === idx
        }"
        role="menuitem"
        @mouseenter="onItemEnter(idx, item)"
        @click.stop="onItemClick(item)"
      >
        <span
          v-if="useLeftCheckCol"
          class="menu-check"
          aria-hidden="true"
        >
          <svg
            v-if="item.checked"
            viewBox="0 0 16 16"
            width="12"
            height="12"
          >
            <path
              v-if="item.type === 'radio'"
              fill="currentColor"
              d="M8 4.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7z"
            />
            <path
              v-else
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M3 8.5l3.2 3.2L13 4.8"
            />
          </svg>
        </span>
        <span class="menu-label">{{ item.label }}</span>
        <span
          v-if="!useLeftCheckCol && item.checked"
          class="menu-check menu-check-right"
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 16 16"
            width="12"
            height="12"
          >
            <path
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M3 8.5l3.2 3.2L13 4.8"
            />
          </svg>
        </span>
        <span
          v-if="item.accelerator && !hasSubmenu(item)"
          class="menu-accel"
        >{{ formatAccelerator(item.accelerator) }}</span>
        <span
          v-else-if="hasSubmenu(item)"
          class="menu-arrow"
          aria-hidden="true"
        >
          <svg
            viewBox="0 0 16 16"
            width="11"
            height="11"
          >
            <path
              fill="none"
              stroke="currentColor"
              stroke-width="1.6"
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M6 3.5L10.5 8 6 12.5"
            />
          </svg>
        </span>

        <menu-dropdown
          v-if="hasSubmenu(item) && openSubIndex === idx"
          :items="item.submenu!"
          :is-submenu="true"
          @trigger="$emit('trigger', $event)"
        />
      </li>
    </template>
  </ul>
</template>

<script setup lang="ts">
import { computed, ref, watch, onMounted, nextTick } from 'vue'
import type { SerializedMenuItem } from '@shared/types/ipc'

defineOptions({ name: 'MenuDropdown' })

const props = withDefaults(defineProps<{
  items: SerializedMenuItem[]
  isSubmenu?: boolean
}>(), {
  isSubmenu: false
})

const emit = defineEmits<{
  trigger: [path: number[]]
}>()

const openSubIndex = ref<number | null>(null)
const listRef = ref<HTMLUListElement | null>(null)

const useLeftCheckCol = computed(() =>
  props.items.filter((item) => item.type === 'checkbox' || item.type === 'radio').length >= 2
)

const hasSubmenu = (item: SerializedMenuItem): boolean =>
  Array.isArray(item.submenu) && item.submenu.length > 0

const formatAccelerator = (accel?: string): string => {
  if (!accel) return ''
  return accel
    .replace(/CommandOrControl|CmdOrCtrl/gi, 'Ctrl')
    .replace(/\bControl\b/gi, 'Ctrl')
    .replace(/\bPlus\b/gi, '+')
    .replace(/\bEscape\b/gi, 'Esc')
}

const onItemEnter = (idx: number, item: SerializedMenuItem): void => {
  if (hasSubmenu(item) && item.enabled) {
    openSubIndex.value = idx
  } else {
    openSubIndex.value = null
  }
}

const onItemClick = (item: SerializedMenuItem): void => {
  if (!item.enabled || hasSubmenu(item)) return
  emit('trigger', item.path)
}

const adjustPosition = (): void => {
  const el = listRef.value
  if (!el) return
  el.style.removeProperty('left')
  el.style.removeProperty('right')
  el.style.removeProperty('top')
  el.style.removeProperty('bottom')
  el.style.removeProperty('max-height')
  el.style.removeProperty('overflow-y')
  const rect = el.getBoundingClientRect()
  const vw = window.innerWidth
  const vh = window.innerHeight
  if (props.isSubmenu) {
    if (rect.right > vw - 8) {
      el.style.left = 'auto'
      el.style.right = 'calc(100% - 2px)'
    }
    if (rect.bottom > vh - 8) {
      const overflow = rect.bottom - (vh - 8)
      el.style.top = `${Math.max(-rect.top + 8, -overflow - 4)}px`
    }
  } else {
    if (rect.right > vw - 8) {
      el.style.left = 'auto'
      el.style.right = '0'
    }
    if (rect.bottom > vh - 8) {
      el.style.maxHeight = `${Math.max(160, vh - rect.top - 12)}px`
      el.style.overflowY = 'auto'
    }
  }
}

watch(() => props.items, () => {
  openSubIndex.value = null
  nextTick(adjustPosition)
})

onMounted(() => {
  nextTick(adjustPosition)
})
</script>

<style scoped>
.typora-menu-popup {
  position: absolute;
  top: 100%;
  left: 0;
  z-index: 2000;
  min-width: 210px;
  max-width: 340px;
  margin: 2px 0 0;
  padding: 4px 0;
  list-style: none;
  background: var(--floatBgColor, #ffffff);
  border: 1px solid var(--floatBorderColor, rgba(0, 0, 0, 0.12));
  border-radius: 6px;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.14), 0 1px 4px rgba(0, 0, 0, 0.08);
  color: var(--editorColor, #333333);
  font-size: 13px;
  line-height: 1.4;
  user-select: none;
}

.typora-menu-popup.is-submenu {
  top: -5px;
  left: calc(100% - 2px);
  margin-top: 0;
}

.typora-menu-sep {
  height: 1px;
  margin: 4px 0;
  background: var(--editorColor10, rgba(0, 0, 0, 0.09));
}

.typora-menu-item {
  position: relative;
  display: flex;
  align-items: center;
  height: 28px;
  padding: 0 12px;
  gap: 8px;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 0.08s ease;
}

.typora-menu-popup.has-check-col .typora-menu-item {
  padding-left: 8px;
}

.typora-menu-item:hover:not(.disabled),
.typora-menu-item.open:not(.disabled) {
  background: var(--floatHoverColor, rgba(0, 0, 0, 0.06));
}

.typora-menu-item.disabled {
  opacity: 0.42;
  cursor: default;
}

.menu-check {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--themeColor, #4183c4);
}

.menu-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

.menu-accel {
  margin-left: 20px;
  flex-shrink: 0;
  font-size: 12px;
  color: var(--editorColor50, #888888);
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
}

.menu-arrow {
  margin-left: 16px;
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  color: var(--editorColor50, #888888);
}
</style>
