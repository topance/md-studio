<template>
  <Teleport to="body">
    <ul
      ref="listRef"
      class="studio-menu-popup"
      :class="{ 'has-check-col': useLeftCheckCol, 'is-submenu': isSubmenu }"
      :style="popupStyle"
      role="menu"
      @mousedown.stop
      @scroll="onListScroll"
    >
      <template
        v-for="(item, idx) in items"
        :key="item.path.join('-') + '-' + idx"
      >
        <li
          v-if="item.type === 'separator'"
          class="studio-menu-sep"
          role="separator"
        />
        <li
          v-else
          :ref="(el) => setItemRef(idx, el)"
          class="studio-menu-item"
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
            :anchor-el="itemRefs[idx] ?? null"
            :level="level + 1"
            :reposition-tick="childRepositionTick"
            @trigger="$emit('trigger', $event)"
          />
        </li>
      </template>
    </ul>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, ref, watch, onMounted, onUnmounted, nextTick } from 'vue'
import type { CSSProperties } from 'vue'
import type { SerializedMenuItem } from '@shared/types/ipc'

defineOptions({ name: 'MenuDropdown' })

const VIEWPORT_MARGIN = 8
const MIN_MENU_HEIGHT = 120

const props = withDefaults(defineProps<{
  items: SerializedMenuItem[]
  isSubmenu?: boolean
  anchorEl?: HTMLElement | null
  level?: number
  repositionTick?: number
}>(), {
  isSubmenu: false,
  anchorEl: null,
  level: 0,
  repositionTick: 0
})

const emit = defineEmits<{
  trigger: [path: number[]]
}>()

const openSubIndex = ref<number | null>(null)
const listRef = ref<HTMLUListElement | null>(null)
const itemRefs = ref<(HTMLElement | null)[]>([])
const childRepositionTick = ref(0)
const positioned = ref(false)

const popupStyle = computed<CSSProperties>(() => ({
  zIndex: 2000 + props.level,
  visibility: positioned.value ? 'visible' : 'hidden'
}))

const setItemRef = (idx: number, el: unknown): void => {
  itemRefs.value[idx] = el instanceof HTMLElement ? el : null
}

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

const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(value, max))

const adjustPosition = (): void => {
  const el = listRef.value
  if (!el) return

  // Reset constraints so getBoundingClientRect reflects the natural menu size.
  el.style.removeProperty('max-height')
  el.style.removeProperty('overflow-y')

  const vw = window.innerWidth
  const vh = window.innerHeight
  const rect = el.getBoundingClientRect()
  const menuW = Math.min(rect.width, Math.max(120, vw - VIEWPORT_MARGIN * 2))
  const menuH = rect.height
  const anchorRect = props.anchorEl?.getBoundingClientRect() ?? null
  const maxLeft = Math.max(VIEWPORT_MARGIN, vw - menuW - VIEWPORT_MARGIN)

  let left = VIEWPORT_MARGIN
  let top = VIEWPORT_MARGIN

  if (props.isSubmenu) {
    if (anchorRect) {
      const rightSideLeft = anchorRect.right - 2
      const leftSideLeft = anchorRect.left - menuW + 2
      if (rightSideLeft + menuW <= vw - VIEWPORT_MARGIN) {
        left = rightSideLeft
      } else if (leftSideLeft >= VIEWPORT_MARGIN) {
        left = leftSideLeft
      } else {
        const spaceRight = vw - VIEWPORT_MARGIN - rightSideLeft
        const spaceLeft = anchorRect.left + 2 - VIEWPORT_MARGIN
        left = spaceRight >= spaceLeft ? maxLeft : VIEWPORT_MARGIN
      }
      top = anchorRect.top - 5
    }

    const maxViewportH = Math.max(MIN_MENU_HEIGHT, vh - VIEWPORT_MARGIN * 2)
    const displayH = Math.min(menuH, maxViewportH)
    if (top + displayH > vh - VIEWPORT_MARGIN) {
      top = Math.max(VIEWPORT_MARGIN, vh - VIEWPORT_MARGIN - displayH)
    } else {
      top = Math.max(VIEWPORT_MARGIN, top)
    }
  } else {
    left = clamp(anchorRect ? anchorRect.left : VIEWPORT_MARGIN, VIEWPORT_MARGIN, maxLeft)
    top = anchorRect ? anchorRect.bottom + 2 : VIEWPORT_MARGIN
    top = Math.max(VIEWPORT_MARGIN, Math.min(top, Math.max(VIEWPORT_MARGIN, vh - MIN_MENU_HEIGHT - VIEWPORT_MARGIN)))
  }

  const availableH = Math.max(MIN_MENU_HEIGHT, vh - top - VIEWPORT_MARGIN)
  if (menuH > availableH) {
    el.style.maxHeight = `${availableH}px`
    el.style.overflowY = 'auto'
  }

  el.style.left = `${Math.round(left)}px`
  el.style.top = `${Math.round(top)}px`
  positioned.value = true

  if (openSubIndex.value !== null) {
    childRepositionTick.value++
  }
}

const onListScroll = (): void => {
  if (openSubIndex.value === null) return
  const listEl = listRef.value
  const activeItemEl = itemRefs.value[openSubIndex.value]
  if (!listEl || !activeItemEl) {
    openSubIndex.value = null
    return
  }
  const listRect = listEl.getBoundingClientRect()
  const itemRect = activeItemEl.getBoundingClientRect()
  if (itemRect.bottom <= listRect.top || itemRect.top >= listRect.bottom) {
    openSubIndex.value = null
  } else {
    childRepositionTick.value++
  }
}

watch(() => props.items, () => {
  openSubIndex.value = null
  itemRefs.value = []
  positioned.value = false
  nextTick(adjustPosition)
})

watch(() => [props.anchorEl, props.repositionTick], () => {
  nextTick(adjustPosition)
})

onMounted(() => {
  nextTick(adjustPosition)
  window.addEventListener('resize', adjustPosition)
})

onUnmounted(() => {
  window.removeEventListener('resize', adjustPosition)
})
</script>

<style>
.studio-menu-popup {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 2000;
  box-sizing: border-box;
  min-width: 210px;
  max-width: min(340px, calc(100vw - 16px));
  margin: 0;
  padding: 5px 0;
  list-style: none;
  overflow-x: hidden;
  background: var(--floatBgColor, #ffffff);
  border: 1px solid var(--floatBorderColor, rgba(0, 0, 0, 0.1));
  border-radius: 8px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.12), 0 1px 4px rgba(0, 0, 0, 0.06);
  color: var(--editorColor, #333333);
  font-size: 13px;
  line-height: 1.4;
  user-select: none;
}

.dark .studio-menu-popup {
  box-shadow: 0 12px 32px rgba(0, 0, 0, 0.44), 0 1px 4px rgba(0, 0, 0, 0.25);
}

.studio-menu-popup .studio-menu-sep {
  height: 1px;
  margin: 4px 10px;
  background: var(--editorColor10, rgba(0, 0, 0, 0.08));
}

.studio-menu-popup .studio-menu-item {
  position: relative;
  display: flex;
  align-items: center;
  height: 27px;
  margin: 0 4px;
  padding: 0 10px;
  border-radius: 5px;
  gap: 8px;
  cursor: pointer;
  white-space: nowrap;
  transition: background-color 0.08s ease;
}

.studio-menu-popup.has-check-col .studio-menu-item {
  padding-left: 7px;
}

.studio-menu-popup .studio-menu-item:hover:not(.disabled),
.studio-menu-popup .studio-menu-item.open:not(.disabled) {
  background: var(--floatHoverColor, rgba(0, 0, 0, 0.06));
}

.studio-menu-popup .studio-menu-item.disabled {
  opacity: 0.42;
  cursor: default;
}

.studio-menu-popup .menu-check {
  width: 16px;
  height: 16px;
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--themeColor, #4183c4);
}

.studio-menu-popup .menu-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}

.studio-menu-popup .menu-accel {
  margin-left: 20px;
  flex-shrink: 0;
  font-size: 12px;
  color: var(--editorColor50, #888888);
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
}

.studio-menu-popup .menu-arrow {
  margin-left: 16px;
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  color: var(--editorColor50, #888888);
}
</style>
