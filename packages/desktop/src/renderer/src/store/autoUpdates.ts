import { h, ref } from 'vue'
import { defineStore } from 'pinia'
import { ElNotification, type NotificationHandle } from 'element-plus'
import type { UpdateProgressInfo } from '@shared/types/ipc'
import notice from '../services/notification'

const NOTIFICATION_Z_INDEX = 10100

const formatSizeMB = (bytes: number): string => {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0.0 MB'
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

const formatProgressMessage = (info: UpdateProgressInfo): string => {
  if (info.phase === 'verifying') {
    return `正在校验 ${info.version} 安装包完整性…`
  }
  if (info.phase === 'launching') {
    return `新版本 ${info.version} 下载完成，正在启动安装向导…`
  }
  const transferredText = formatSizeMB(info.transferred)
  if (info.percent !== null && info.total > 0) {
    return `正在下载 ${info.version}：${info.percent}%（${transferredText} / ${formatSizeMB(info.total)}）`
  }
  return `正在下载 ${info.version}（已下载 ${transferredText}）…`
}

export const useAutoUpdatesStore = defineStore('autoUpdates', () => {
  const progressState = ref<UpdateProgressInfo | null>(null)
  let progressHandle: NotificationHandle | null = null

  const closeProgressNotice = (): void => {
    const handle = progressHandle
    progressHandle = null
    progressState.value = null
    handle?.close()
  }

  const updateProgressNotice = (info: UpdateProgressInfo): void => {
    progressState.value = info
    if (progressHandle) return

    progressHandle = ElNotification({
      title: '下载更新',
      type: 'info',
      duration: 0,
      position: 'bottom-right',
      showClose: true,
      zIndex: NOTIFICATION_Z_INDEX,
      customClass: ['mt-notification', 'mt-info'],
      message: () => {
        const current = progressState.value
        if (!current) return h('div', { class: 'mt-update-progress' })
        const indeterminate = current.percent === null
        const fillWidth = indeterminate ? undefined : `${Math.max(0, Math.min(100, current.percent ?? 0))}%`
        return h('div', { class: 'mt-update-progress' }, [
          h('div', { class: 'mt-update-progress__text' }, formatProgressMessage(current)),
          h('div', { class: 'mt-update-progress__track' }, [
            h('div', {
              class: ['mt-update-progress__fill', indeterminate ? 'is-indeterminate' : ''],
              style: fillWidth ? { width: fillWidth } : undefined
            })
          ])
        ])
      },
      onClose: () => {
        progressHandle = null
      }
    })
  }

  function LISTEN_FOR_UPDATE(): void {
    window.electron.ipcRenderer.on('mt::UPDATE_ERROR', (_e, message) => {
      closeProgressNotice()
      notice.notify({
        title: '检查更新失败',
        type: 'error',
        time: 10000,
        message: String(message ?? '')
      })
    })
    window.electron.ipcRenderer.on('mt::UPDATE_NOT_AVAILABLE', (_e, message) => {
      notice.notify({
        title: '检查更新',
        type: 'primary',
        message: String(message ?? '')
      })
    })
    window.electron.ipcRenderer.on('mt::UPDATE_PROGRESS', (_e, info) => {
      if (!info || typeof info !== 'object') return
      updateProgressNotice(info)
    })
    window.electron.ipcRenderer.on('mt::UPDATE_DOWNLOADED', (_e, message) => {
      closeProgressNotice()
      notice.notify({
        title: '更新准备就绪',
        type: 'info',
        time: 8000,
        message: String(message ?? '')
      })
    })
    window.electron.ipcRenderer.on('mt::UPDATE_AVAILABLE', (_e, message) => {
      closeProgressNotice()
      let decided = false
      const sendDecision = (needUpdate: boolean): void => {
        if (decided) return
        decided = true
        window.electron.ipcRenderer.send('mt::NEED_UPDATE', { needUpdate })
      }

      notice
        .notify({
          title: '发现新版本',
          type: 'primary',
          time: 0,
          message: String(message ?? ''),
          actions: [
            {
              label: '立即下载更新',
              primary: true,
              onClick: () => sendDecision(true)
            },
            {
              label: '稍后',
              onClick: () => sendDecision(false)
            }
          ]
        })
        .catch(() => {
          sendDecision(false)
        })
    })
  }

  return { LISTEN_FOR_UPDATE }
})
