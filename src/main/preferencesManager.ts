import { app } from 'electron'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs'
import { join } from 'path'
import {
  defaultPreferences,
  normalizePreferences,
  type WebCellPreferences
} from '../shared/preferences'
import type { ThemeId } from '../shared/themes'

let prefs: WebCellPreferences = defaultPreferences()
let prefsPath = ''

export function initPreferences(): void {
  const dir = app.getPath('userData')
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
  prefsPath = join(dir, 'preferences.json')
  const downloadPath = app.getPath('downloads')

  if (existsSync(prefsPath)) {
    try {
      const parsed = JSON.parse(readFileSync(prefsPath, 'utf-8')) as Partial<WebCellPreferences>
      prefs = normalizePreferences(parsed, downloadPath)
    } catch {
      prefs = defaultPreferences(downloadPath)
      persist()
    }
  } else {
    prefs = defaultPreferences(downloadPath)
    persist()
  }
}

function persist(): void {
  writeFileSync(prefsPath, JSON.stringify(prefs, null, 2), 'utf-8')
}

export function getPreferences(): WebCellPreferences {
  return { ...prefs }
}

export function updatePreferences(updates: Partial<WebCellPreferences>): WebCellPreferences {
  prefs = normalizePreferences({ ...prefs, ...updates }, app.getPath('downloads'))
  persist()
  return { ...prefs }
}

export function setTheme(theme: ThemeId): WebCellPreferences {
  return updatePreferences({ theme })
}

export function applyLaunchAtLogin(enabled: boolean): void {
  app.setLoginItemSettings({ openAtLogin: enabled, openAsHidden: false })
}
