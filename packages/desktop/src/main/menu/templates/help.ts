import { shell, type BrowserWindow, type MenuItemConstructorOptions } from 'electron'
import * as actions from '../actions/help'
import { checkUpdates } from '../actions/marktext'
import { t } from '../../i18n'

const REPO_URL = 'https://github.com/topance/md-studio'
const PROFILE_URL = 'https://github.com/topance'

export default function(): MenuItemConstructorOptions {
  const submenu: MenuItemConstructorOptions[] = [
    {
      label: t('menu.help.markdownReference'),
      click() {
        shell.openExternal('https://commonmark.org/help/')
      }
    },
    {
      label: t('menu.help.changelog'),
      click() {
        shell.openExternal(`${REPO_URL}/releases`)
      }
    },
    {
      type: 'separator'
    },
    {
      label: t('menu.help.followUs'),
      click() {
        shell.openExternal(PROFILE_URL)
      }
    },
    {
      label: t('menu.help.support'),
      click() {
        shell.openExternal(REPO_URL)
      }
    },
    {
      type: 'separator'
    },
    {
      label: t('menu.help.askQuestion'),
      click() {
        shell.openExternal(`${REPO_URL}/issues`)
      }
    },
    {
      label: t('menu.help.reportBug'),
      click() {
        shell.openExternal(`${REPO_URL}/issues/new`)
      }
    },
    {
      label: t('menu.help.viewSource'),
      click() {
        shell.openExternal(REPO_URL)
      }
    },
    {
      type: 'separator'
    },
    {
      label: t('menu.help.license'),
      click() {
        shell.openExternal(`${REPO_URL}/blob/develop/LICENSE`)
      }
    }
  ]

  const helpMenu: MenuItemConstructorOptions = {
    label: t('menu.help.help'),
    role: 'help',
    submenu
  }

  submenu.push(
    {
      type: 'separator'
    },
    {
      label: t('menu.help.checkUpdates'),
      click(_menuItem, browserWindow) {
        checkUpdates((browserWindow as BrowserWindow | undefined) ?? null)
      }
    }
  )

  if (process.platform !== 'darwin') {
    submenu.push(
      {
        type: 'separator'
      },
      {
        label: t('menu.help.about'),
        click(_menuItem, browserWindow) {
          actions.showAboutDialog(browserWindow as BrowserWindow | undefined)
        }
      }
    )
  }
  return helpMenu
}
