<template>
  <setting-row
    class="pref-switch-item"
    :description="description"
    :notes="supportingNotes"
    :more="more"
    :disabled="disable"
    compact
  >
    <template #default="{ descriptionId }">
      <el-switch
        v-model="status"
        :aria-label="description"
        :aria-describedby="descriptionId"
        :disabled="disable"
      />
    </template>
  </setting-row>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import SettingRow from '../settingRow.vue'
import type { PrefControlBaseProps } from '../types'

interface BoolProps extends PrefControlBaseProps {
  bool: boolean
  onChange: (value: boolean) => void
  detailedDescription?: string
}

const props = withDefaults(defineProps<BoolProps>(), {
  description: '',
  notes: '',
  more: '',
  detailedDescription: '',
  disable: false
})

const supportingNotes = computed(() => [props.notes, props.detailedDescription].filter(Boolean).join(' '))

const status = computed({
  get: () => props.bool,
  set: (value: boolean | string | number) => props.onChange(Boolean(value))
})

</script>

<style>
.el-switch {
  --el-switch-on-color: var(--themeColor, #4183c4);
  --el-switch-off-color: var(--editorColor10, rgba(0, 0, 0, 0.16));
  height: 20px;
}

.el-switch .el-switch__core {
  min-width: 34px;
  height: 18px;
  border-radius: 999px;
  border: 1px solid var(--editorColor10, rgba(0, 0, 0, 0.14));
  background: var(--editorColor10, rgba(0, 0, 0, 0.16));
  box-sizing: border-box;
  transition: background-color 0.18s ease, border-color 0.18s ease;
}

span.el-switch__core .el-switch__action,
span.el-switch__core::after {
  width: 14px;
  height: 14px;
  background: #ffffff;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.22);
}

span.el-switch__label {
  color: var(--editorColor50);
}

.el-switch.is-checked .el-switch__core {
  border-color: var(--themeColor, #4183c4);
  background-color: var(--themeColor, #4183c4);
}
</style>
