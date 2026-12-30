import { BrowserWindow, Menu, ipcMain } from 'electron'
import { COMMANDS } from '../../commands'
import type { CommandManager } from '../../commands'
import { isOsx } from '../../config'
import { checkForUpdates, handleUpdateDecision, cancelUpdateDownload } from '../../updater'

ipcMain.on('mt::NEED_UPDATE', (_e, payload?: { needUpdate?: boolean; sessionId?: number }) => {
  void handleUpdateDecision(!!payload?.needUpdate, payload?.sessionId)
})

ipcMain.on('mt::CANCEL_UPDATE', (_e, payload?: { sessionId?: number }) => {
  cancelUpdateDownload(payload?.sessionId)
})

ipcMain.on('mt::check-for-update', (e) => {
  const senderWin = BrowserWindow.fromWebContents(e.sender)
  checkUpdates(senderWin)
})

export const userSetting = (): void => {
  ipcMain.emit('app-create-settings-window')
}

export const checkUpdates = (browserWindow: BrowserWindow | null): void => {
  void checkForUpdates(browserWindow)
}

export const osxHide = (): void => {
  if (isOsx) {
    Menu.sendActionToFirstResponder('hide:')
  }
}

export const osxHideAll = (): void => {
  if (isOsx) {
    Menu.sendActionToFirstResponder('hideOtherApplications:')
  }
}

export const osxShowAll = (): void => {
  if (isOsx) {
    Menu.sendActionToFirstResponder('unhideAllApplications:')
  }
}


export const loadMarktextCommands = (commandManager: CommandManager): void => {
  commandManager.add(COMMANDS.MT_HIDE, osxHide)
  commandManager.add(COMMANDS.MT_HIDE_OTHERS, osxHideAll)
}
