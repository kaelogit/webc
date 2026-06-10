/** WebCatalog-style display modes */
export type WindowPreset = 'vertical' | 'classic' | 'wide'

export interface WindowConfig {
  preset: WindowPreset
  width: number
  height: number
}

export interface WindowPresetOption {
  id: WindowPreset
  label: string
  description: string
  width: number
  height: number
  aspect: number
}

/** Galaxy Z Fold inner screen (portrait) — unfolded, not a narrow phone strip */
export const FOLD_INNER_WIDTH = 884
export const FOLD_INNER_HEIGHT = 1104

export const WINDOW_PRESETS: WindowPresetOption[] = [
  {
    id: 'vertical',
    label: 'Fold',
    description: 'Unfolded foldable inner screen — Instagram, WhatsApp, mobile sites',
    width: FOLD_INNER_WIDTH,
    height: FOLD_INNER_HEIGHT,
    aspect: FOLD_INNER_WIDTH / FOLD_INNER_HEIGHT
  },
  {
    id: 'classic',
    label: 'Classic',
    description: 'Top tabs — Gmail, Slack, standard desktop sites',
    width: 1280,
    height: 800,
    aspect: 1280 / 800
  },
  {
    id: 'wide',
    label: 'Wide',
    description: 'Left sidebar tabs — dashboards, admin panels, multitasking',
    width: 1440,
    height: 900,
    aspect: 1440 / 900
  }
]

const LEGACY_PRESET_MAP: Record<string, WindowPreset> = {
  mobile: 'vertical',
  tablet: 'vertical',
  desktop: 'classic',
  vertical: 'vertical',
  classic: 'classic',
  wide: 'wide'
}

export function normalizeWindowPreset(raw: string | undefined | null): WindowPreset {
  if (!raw) return 'classic'
  return LEGACY_PRESET_MAP[raw] ?? 'classic'
}

export function getWindowPreset(id: WindowPreset): WindowPresetOption {
  return WINDOW_PRESETS.find((p) => p.id === id) ?? WINDOW_PRESETS[1]
}

export function getWindowPresetLabel(preset: WindowPreset | string): string {
  return getWindowPreset(normalizeWindowPreset(preset)).label
}

export function isFoldPreset(preset: WindowPreset | string): boolean {
  return normalizeWindowPreset(preset) === 'vertical'
}

export function defaultWindowConfig(): WindowConfig {
  const p = WINDOW_PRESETS[1]
  return { preset: p.id, width: p.width, height: p.height }
}

export function configFromPreset(preset: WindowPreset): WindowConfig {
  const p = getWindowPreset(preset)
  return { preset: p.id, width: p.width, height: p.height }
}
