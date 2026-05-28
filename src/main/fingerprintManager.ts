import { createHash } from 'crypto'
import type { FingerprintProfile } from '../shared/fingerprint'

const USER_AGENTS = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0',
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
]

const SCREENS = [
  { width: 1920, height: 1080, colorDepth: 24 },
  { width: 1366, height: 768, colorDepth: 24 },
  { width: 1536, height: 864, colorDepth: 24 },
  { width: 1440, height: 900, colorDepth: 24 },
  { width: 2560, height: 1440, colorDepth: 24 }
]

const TIMEZONES = [
  'America/New_York',
  'America/Chicago',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Paris',
  'Europe/Berlin',
  'Asia/Tokyo',
  'Asia/Singapore',
  'Australia/Sydney'
]

const LANGUAGES = ['en-US', 'en-GB', 'fr-FR', 'de-DE', 'es-ES', 'pt-BR', 'ja-JP']

const WEBGL = [
  { vendor: 'Intel Inc.', renderer: 'Intel Iris OpenGL Engine' },
  { vendor: 'Google Inc. (NVIDIA)', renderer: 'ANGLE (NVIDIA GeForce GTX 1060 Direct3D11 vs_5_0 ps_5_0)' },
  { vendor: 'Google Inc. (Intel)', renderer: 'ANGLE (Intel UHD Graphics 630 Direct3D11 vs_5_0 ps_5_0)' }
]

function seedIndex(seed: string, offset: number, mod: number): number {
  const hex = createHash('md5').update(seed).digest('hex')
  return parseInt(hex.slice(offset, offset + 4), 16) % mod
}

export function generateFingerprintProfile(appId: string): FingerprintProfile {
  const ua = USER_AGENTS[seedIndex(appId, 0, USER_AGENTS.length)]
  const isMac = ua.includes('Macintosh')
  const screen = SCREENS[seedIndex(appId, 4, SCREENS.length)]
  const language = LANGUAGES[seedIndex(appId, 8, LANGUAGES.length)]
  const webgl = WEBGL[seedIndex(appId, 12, WEBGL.length)]
  const hex = createHash('md5').update(appId).digest('hex')

  return {
    userAgent: ua,
    platform: isMac ? 'MacIntel' : ua.includes('Linux') ? 'Linux x86_64' : 'Win32',
    language,
    languages: [language, 'en'],
    timezone: TIMEZONES[seedIndex(appId, 16, TIMEZONES.length)],
    screen,
    hardwareConcurrency: [4, 6, 8, 12][seedIndex(appId, 20, 4)],
    deviceMemory: [4, 8, 16][seedIndex(appId, 24, 3)],
    webglVendor: webgl.vendor,
    webglRenderer: webgl.renderer,
    canvasNoise: parseInt(hex.slice(0, 8), 16),
    audioNoise: parseInt(hex.slice(8, 12), 16) / 100000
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
