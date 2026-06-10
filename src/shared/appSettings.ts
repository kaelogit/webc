import type { AppStartupMode, ExternalLinkPolicy } from './preferences'

export type { AppStartupMode, ExternalLinkPolicy }

export const DEFAULT_STARTUP_MODE: AppStartupMode = 'restore'

export const STARTUP_MODES: { id: AppStartupMode; label: string; description: string }[] = [
  { id: 'restore', label: 'Continue where you left off', description: 'Restore your last open tabs' },
  { id: 'home', label: 'Open home page', description: 'Always start on the app home URL' }
]

export const EXTERNAL_LINK_POLICIES: { id: ExternalLinkPolicy; label: string; description: string }[] = [
  { id: 'new_tab', label: 'Open in new tab', description: 'Keep external links inside the app' },
  {
    id: 'external_browser',
    label: 'Open in default browser',
    description: 'Links to other sites open in Chrome, Edge, etc.'
  }
]

export function normalizeStartupMode(raw: string | undefined | null): AppStartupMode {
  return raw === 'home' ? 'home' : 'restore'
}

export function normalizeExternalLinkPolicy(raw: string | undefined | null): ExternalLinkPolicy {
  return raw === 'external_browser' ? 'external_browser' : 'new_tab'
}
