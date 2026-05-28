export type ProxySignalLevel = 0 | 1 | 2 | 3 | 4
export type ProxySignalLabel = 'Offline' | 'Very slow' | 'Slow' | 'Good' | 'Excellent'

export interface ProxyTestResult {
  ok: boolean
  latencyMs: number
  signal: ProxySignalLevel
  label: ProxySignalLabel
}

export function scoreProxyLatency(
  ok: boolean,
  latencyMs: number
): { signal: ProxySignalLevel; label: ProxySignalLabel } {
  if (!ok) return { signal: 0, label: 'Offline' }
  if (latencyMs > 3000) return { signal: 1, label: 'Very slow' }
  if (latencyMs > 1500) return { signal: 2, label: 'Slow' }
  if (latencyMs > 700) return { signal: 3, label: 'Good' }
  return { signal: 4, label: 'Excellent' }
}
