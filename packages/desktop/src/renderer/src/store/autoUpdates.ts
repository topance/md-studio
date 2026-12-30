import { h, ref } from 'vue'
import { defineStore } from 'pinia'
import { ElNotification, type NotificationHandle } from 'element-plus'
import type { UpdateAvailableInfo, UpdateProgressInfo } from '@shared/types/ipc'
import notice from '../services/notification'

const NOTIFICATION_Z_INDEX = 10100

const formatSizeMB = (bytes: number): string => {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0.0 MB'
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

const formatProgressMessage = (info: UpdateProgressInfo): string => {
  if (info.phase === 'checking') {
    return '正在检查新版本，请稍候…'
  }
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

const parseAvailablePayload = (raw: UpdateAvailableInfo | string | undefined): UpdateAvailableInfo => {
  if (raw && typeof raw === 'object' && 'message' in raw) {
    return raw
  }
  return {
    sessionId: 0,
    version: '',
    message: String(raw ?? '')
  }
}

export const useAutoUpdatesStore = defineStore('autoUpdates', () => {
  const progressState = ref<UpdateProgressInfo | null>(null)
  let progressHandle: NotificationHandle | null = null
  let dismissedProgressSessionId: number | null = null
  let availableHandle: NotificationHandle | null = null

  const closeProgressNotice = (): void => {
    const handle = progressHandle
    progressHandle = null
    progressState.value = null
    handle?.close()
  }

  const closeAvailableNotice = (): void => {
    const handle = availableHandle
    availableHandle = null
    handle?.close()
  }

  const updateProgressNotice = (info: UpdateProgressInfo): void => {
    if (dismissedProgressSessionId === info.sessionId && info.phase === 'downloading') {
      progressState.value = info
      return
    }
    if (info.phase === 'checking') {
      dismissedProgressSessionId = null
    }
    progressState.value = info
    if (progressHandle) return

    progressHandle = ElNotification({
      title: info.phase === 'checking' ? '检查更新' : '下载更新',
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
        const children = [
          h('div', { class: 'mt-update-progress__text' }, formatProgressMessage(current)),
          h('div', { class: 'mt-update-progress__track' }, [
            h('div', {
              class: ['mt-update-progress__fill', indeterminate ? 'is-indeterminate' : ''],
              style: fillWidth ? { width: fillWidth } : undefined
            })
          ])
        ]
        if (current.phase === 'downloading') {
          children.push(
            h('div', { class: 'mt-notification__actions' }, [
              h(
                'button',
                {
                  type: 'button',
                  class: 'plain-button mt-notification__action',
                  onClick: (event: MouseEvent) => {
                    event.preventDefault()
                    event.stopPropagation()
                    window.electron.ipcRenderer.send('mt::CANCEL_UPDATE', {
                      sessionId: current.sessionId
                    })
                    closeProgressNotice()
                  }
                },
                '取消下载'
              )
            ])
          )
        }
        return h('div', { class: 'mt-update-progress' }, children)
      },
      onClose: () => {
        if (progressState.value?.phase === 'downloading') {
          dismissedProgressSessionId = progressState.value.sessionId
        }
        progressHandle = null
      }
    })
  }

  function LISTEN_FOR_UPDATE(): void {
    window.electron.ipcRenderer.on('mt::UPDATE_ERROR', (_e, message) => {
      dismissedProgressSessionId = null
      closeProgressNotice()
      notice.notify({
        title: '检查更新失败',
        type: 'error',
        time: 10000,
        message: String(message ?? '')
      })
    })
    window.electron.ipcRenderer.on('mt::UPDATE_NOT_AVAILABLE', (_e, message) => {
      dismissedProgressSessionId = null
      closeProgressNotice()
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
      dismissedProgressSessionId = null
      closeProgressNotice()
      notice.notify({
        title: '更新准备就绪',
        type: 'info',
        time: 8000,
        message: String(message ?? '')
      })
    })
    window.electron.ipcRenderer.on('mt::UPDATE_AVAILABLE', (_e, raw) => {
      dismissedProgressSessionId = null
      closeProgressNotice()
      closeAvailableNotice()
      const payload = parseAvailablePayload(raw)
      let decided = false
      const sendDecision = (needUpdate: boolean): void => {
        if (decided) return
        decided = true
        window.electron.ipcRenderer.send('mt::NEED_UPDATE', {
          needUpdate,
          sessionId: payload.sessionId || undefined
        })
      }

      availableHandle = ElNotification({
        title: '发现新版本',
        type: 'primary',
        duration: 0,
        position: 'bottom-right',
        showClose: true,
        zIndex: NOTIFICATION_Z_INDEX,
        customClass: ['mt-notification', 'mt-primary'],
        message: () => h('div', { class: 'mt-notification__body has-actions' }, [
          h('div', { class: 'mt-notification__text' }, payload.message),
          h('div', { class: 'mt-notification__actions' }, [
            h(
              'button',
              {
                type: 'button',
                class: 'plain-button mt-notification__action is-primary',
                onClick: (event: MouseEvent) => {
                  event.preventDefault()
                  event.stopPropagation()
                  sendDecision(true)
                  closeAvailableNotice()
                }
              },
              '立即下载更新'
            ),
            h(
              'button',
              {
                type: 'button',
                class: 'plain-button mt-notification__action',
                onClick: (event: MouseEvent) => {
                  event.preventDefault()
                  event.stopPropagation()
                  sendDecision(false)
                  closeAvailableNotice()
                }
              },
              '稍后'
            )
          ])
        ]),
        onClose: () => {
          availableHandle = null
          sendDecision(false)
        }
      })
    })
  }

  return { LISTEN_FOR_UPDATE }
})
