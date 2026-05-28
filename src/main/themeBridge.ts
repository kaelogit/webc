import { BrowserWindow } from 'electron'
import { THEME_BACKGROUNDS, type ThemeId } from '../shared/themes'

export function applyThemeToAllWindows(theme: ThemeId): void {
  const bg = THEME_BACKGROUNDS[theme] ?? THEME_BACKGROUNDS.midnight
  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed()) {
      win.setBackgroundColor(bg)
      win.webContents.send('theme:changed', theme)
    }
  }
}
