import { ProxyAgent, fetch } from 'npm:undici@6'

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

/** Route a lightweight HTTP request through the proxy and measure round-trip time. */
export async function testProxyConnection(
  host: string,
  port: number,
  username: string,
  password: string
): Promise<{ ok: boolean; latencyMs: number }> {
  const started = Date.now()
  const proxyUrl = `http://${encodeURIComponent(username)}:${encodeURIComponent(password)}@${host}:${port}`

  try {
    const agent = new ProxyAgent(proxyUrl)
    const res = await fetch('http://cp.cloudflare.com/generate_204', {
      dispatcher: agent,
      signal: AbortSignal.timeout(15000)
    })
    const latencyMs = Date.now() - started
    return { ok: res.status === 204 || res.ok, latencyMs }
  } catch {
    return { ok: false, latencyMs: Date.now() - started }
  }
}
