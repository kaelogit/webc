import type { WindowPreset } from './windowPresets'
import type { FingerprintProfile } from './fingerprint'

/** Samsung Galaxy Z Fold class — Android Chrome mobile UA */
const FOLD_UA =
  'Mozilla/5.0 (Linux; Android 15; SM-F966B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36'

export function buildDesktopUserAgent(chromeVersion = process.versions?.chrome ?? '131.0.0.0'): string {
  const platform =
    process.platform === 'darwin'
      ? 'Macintosh; Intel Mac OS X 10_15_7'
      : process.platform === 'win32'
        ? 'Windows NT 10.0; Win64; x64'
        : 'X11; Linux x86_64'

  return `Mozilla/5.0 (${platform}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${chromeVersion} Safari/537.36`
}

/** Keep display-mode metadata in sync; desktop UA matches the embedded Chromium version. */
export function tailorFingerprintForPreset(
  profile: FingerprintProfile,
  preset: WindowPreset | string
): FingerprintProfile {
  if (preset === 'vertical') {
    profile.userAgent = FOLD_UA
    profile.platform = 'Linux armv81l'
    profile.deviceMemory = 12
    profile.hardwareConcurrency = 8
  } else {
    profile.userAgent = buildDesktopUserAgent()
    profile.platform = process.platform === 'darwin' ? 'MacIntel' : 'Win32'
  }
  return profile
}

export function getUserAgentForPreset(preset: WindowPreset | string): string {
  return preset === 'vertical' ? FOLD_UA : buildDesktopUserAgent()
}

export function isVerticalPreset(preset: WindowPreset | string): boolean {
  return preset === 'vertical'
}

export function isWidePreset(preset: WindowPreset | string): boolean {
  return preset === 'wide'
}

export function usesSideTabs(preset: WindowPreset | string): boolean {
  return preset === 'wide'
}

export function usesBottomTabs(preset: WindowPreset | string): boolean {
  return preset === 'vertical'
}
