<template>
  <section class="pref-compound-item">
    <div class="pref-compound-head">
      <slot name="head" />
    </div>
    <div class="pref-compound-body">
      <slot name="children" />
    </div>
    <setting-note v-if="notes">
      {{ notes }}
    </setting-note>
  </section>
</template>

<script setup lang="ts">
import SettingNote from '../settingNote.vue'

defineProps<{
  notes?: string
}>()
</script>

<style>
.pref-compound-item {
  font-size: 13.5px;
  user-select: none;
  margin: 0 0 22px;
  padding-bottom: 18px;
  border-bottom: 1px solid var(--editorColor10);
  color: var(--editorColor);

  &:last-child {
    border-bottom: none;
    padding-bottom: 0;
  }

  & .pref-compound-head {
    margin-bottom: 10px;
  }

  & .pref-compound-head h6.title {
    margin: 0;
    padding-bottom: 2px;
    font-size: 13.5px;
    font-weight: 600;
    color: var(--editorColor);
  }

  & .pref-compound-body {
    padding: 0;
  }

  & .description {
    margin-bottom: 8px;
    & i {
      cursor: pointer;
      opacity: 0.7;
      color: var(--iconColor);
    }
    & i:hover {
      color: var(--themeColor);
    }
  }
}
</style>
