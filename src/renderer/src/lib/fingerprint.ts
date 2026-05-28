import type { FingerprintProfile } from '../../../preload/index'
import type { AppRecord } from '../env'

export function parseFingerprintFromApp(app: AppRecord): FingerprintProfile | null {
  if (!app.fingerprint_profile) return null
  try {
    return JSON.parse(app.fingerprint_profile) as FingerprintProfile
  } catch {
    return null
  }
}

export function fingerprintLabel(fp: FingerprintProfile): string {
  return `${fp.screen.width}×${fp.screen.height} · ${fp.timezone.split('/').pop()}`
}
