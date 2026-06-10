import { app, screen } from 'electron'
import os from 'os'
import type { FingerprintProfile } from '../shared/fingerprint'
import { buildDesktopUserAgent } from '../shared/deviceProfile'

/** System-aligned profile for the Security page — not used to spoof the browser. */
export function generateFingerprintProfile(_appId: string): FingerprintProfile {
  const primary = screen.getPrimaryDisplay()
  const locale = app.getLocale().replace('_', '-')
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone

  return {
    userAgent: buildDesktopUserAgent(),
    platform: process.platform === 'darwin' ? 'MacIntel' : process.platform === 'win32' ? 'Win32' : 'Linux x86_64',
    language: locale,
    languages: [locale, locale.split('-')[0] || 'en'],
    timezone,
    screen: {
      width: primary.size.width,
      height: primary.size.height,
      colorDepth: 24
    },
    hardwareConcurrency: Math.max(1, os.cpus().length),
    deviceMemory: 8,
    webglVendor: '',
    webglRenderer: '',
    canvasNoise: 0,
    audioNoise: 0
  }
}

export function serializeFingerprint(profile: FingerprintProfile): string {
  return JSON.stringify(profile)
}

export function parseFingerprint(raw: string | null | undefined): FingerprintProfile | null {
  if (!raw) return null
  try {
    return JSON.parse(raw) as FingerprintProfile
  } catch {
    return null
  }
}

export function getOrCreateFingerprint(appId: string, existing: string | null): FingerprintProfile {
  return parseFingerprint(existing) ?? generateFingerprintProfile(appId)
}
