const APP_NAME = 'MD Studio'

// Linux/Windows window managers, taskbars and task switchers identify the
// application from the trailing "- AppName" of the title. macOS already shows
// the app name in the menu bar and Dock, so its title stays document-only.
export function buildWindowTitle(
  filename: string | undefined,
  projectName: string,
  isOsx: boolean,
  isSaved = true
): string {
  const dirtyPrefix = !isSaved && filename ? '• ' : ''
  let title: string
  if (filename) {
    title = projectName ? `${dirtyPrefix}${filename} - ${projectName}` : `${dirtyPrefix}${filename}`
  } else {
    title = projectName
  }

  if (isOsx) return title
  return title ? `${title} - ${APP_NAME}` : APP_NAME
}
