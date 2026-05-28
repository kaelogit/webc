export function isProxyExpired(proxy: { status: string; expires_at: string | null }): boolean {
  if (proxy.status === 'expired') return true
  if (!proxy.expires_at) return false
  return new Date(proxy.expires_at).getTime() <= Date.now()
}

export function isProxyActive(proxy: { status: string; expires_at: string | null }): boolean {
  return proxy.status === 'active' && !isProxyExpired(proxy)
}
