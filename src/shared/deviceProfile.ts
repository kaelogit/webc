import type { WindowPreset } from './windowPresets'
import type { FingerprintProfile } from './fingerprint'

const MOBILE_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1'

const DESKTOP_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

/** Match browser fingerprint to display mode so sites serve the right layout. */
export function tailorFingerprintForPreset(
  profile: FingerprintProfile,
  preset: WindowPreset | string
): FingerprintProfile {
  if (preset === 'vertical') {
    profile.userAgent = MOBILE_UA
    profile.platform = 'iPhone'
    profile.deviceMemory = 4
    profile.hardwareConcurrency = 6
  } else {
    profile.userAgent = DESKTOP_UA
    profile.platform = 'Win32'
  }
  return profile
}

export function getUserAgentForPreset(preset: WindowPreset | string): string {
  return preset === 'vertical' ? MOBILE_UA : DESKTOP_UA
}

export function isVerticalPreset(preset: WindowPreset | string): boolean {
  return preset === 'vertical'
}

export function isWidePreset(preset: WindowPreset | string): boolean {
  return preset === 'wide'
}

export function usesSideTabs(preset: WindowPreset | string): boolean {
  return preset === 'vertical' || preset === 'wide'
}
