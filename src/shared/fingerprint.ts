export interface FingerprintProfile {
  userAgent: string
  platform: string
  language: string
  languages: string[]
  timezone: string
  screen: { width: number; height: number; colorDepth: number }
  hardwareConcurrency: number
  deviceMemory: number
  webglVendor: string
  webglRenderer: string
  canvasNoise: number
  audioNoise: number
}

export function fingerprintSummary(fp: FingerprintProfile): string {
  return `${fp.screen.width}×${fp.screen.height} · ${fp.timezone} · ${fp.hardwareConcurrency} cores`
}
