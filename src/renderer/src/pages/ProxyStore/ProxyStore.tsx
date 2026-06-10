import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useProxyStore, type ProxyListing } from '../../store/proxyStore'
import { useAppStore } from '../../store/appStore'
import { countryDisplayName, formatPrice, PROXY_ACCESS_DAYS, PROXY_REPLACEMENT_HOURS } from '@shared/proxyStore'
import CountryFlag from '../../components/CountryFlag'
import type { ProxyTestResult } from '@shared/proxyTest'
import { isProxyActive } from '@shared/proxyExpiry'
import ReportProxyModal from '../../components/ReportProxyModal'
import MyProxyReports from '../../components/MyProxyReports'
import { useReportStore } from '../../store/reportStore'
import type { AppRecord, PurchasedProxyRecord } from '../../env'

type Tab = 'shop' | 'mine'
type TypeFilter = 'all' | 'datacenter' | 'residential'

function CopyField({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    await navigator.clipboard.writeText(value)
    setCopied(true)
    setTimeout(() => setCopied(false), 1500)
  }

  return (
    <div>
      <p className="text-[10px] uppercase tracking-wider text-muted mb-1">{label}</p>
      <div className="flex items-center gap-2">
        <code className="flex-1 text-xs font-mono text-white bg-surface-hover px-2.5 py-1.5 rounded-lg truncate">
          {value}
        </code>
        <button type="button" onClick={copy} className="btn-secondary text-[10px] px-2.5 py-1.5 shrink-0">
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
    </div>
  )
}

function ListingRow({
  listing,
  selected,
  onSelect
}: {
  listing: ProxyListing
  selected: boolean
  onSelect: () => void
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`w-full text-left px-4 py-3 border-b border-border transition ${
        selected ? 'bg-accent/10 border-l-2 border-l-accent' : 'hover:bg-surface-hover border-l-2 border-l-transparent'
      }`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <CountryFlag code={listing.country} size={20} />
            <span className="text-sm font-medium text-white truncate">
              {listing.city ? `${listing.city}, ` : ''}
              {listing.countryName}
            </span>
          </div>
          <p className="text-[11px] text-muted mt-0.5 capitalize">
            {listing.type} · {listing.maskedAddress}
          </p>
        </div>
        <span className="text-sm font-semibold text-white shrink-0">
          {formatPrice(listing.price)} · {listing.accessDays}d
        </span>
      </div>
    </button>
  )
}

function ProxySignalBars({
  signal,
  label,
  latencyMs,
  testing
}: {
  signal: number
  label: string
  latencyMs?: number
  testing?: boolean
}) {
  const activeColor =
    signal === 0 ? 'bg-red-500' : signal <= 2 ? 'bg-amber-400' : signal === 3 ? 'bg-green-400' : 'bg-green-500'

  return (
    <div className="flex items-center gap-3">
      <div className="flex items-end gap-0.5 h-6 shrink-0">
        {[1, 2, 3, 4].map((bar) => (
          <div
            key={bar}
            className={`w-1.5 rounded-sm transition-colors ${bar <= signal ? activeColor : 'bg-surface-hover'}`}
            style={{ height: `${bar * 25}%` }}
          />
        ))}
      </div>
      <div className="min-w-0">
        <p className={`text-sm font-medium ${testing ? 'text-muted' : signal === 0 ? 'text-red-400' : 'text-white'}`}>
          {testing ? 'Testing connection…' : label}
        </p>
        {!testing && latencyMs != null && (
          <p className="text-xs text-muted mt-0.5">{latencyMs}ms response time</p>
        )}
      </div>
    </div>
  )
}

function DetailPanel({
  listing,
  buying,
  testing,
  testResult,
  testError,
  onBuy,
  onTest
}: {
  listing: ProxyListing | null
  buying: boolean
  testing: boolean
  testResult: ProxyTestResult | null
  testError: string | null
  onBuy: () => void
  onTest: () => void
}) {
  if (!listing) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center p-8">
        <div className="w-14 h-14 rounded-2xl bg-surface-hover flex items-center justify-center text-2xl mb-4">
          🛒
        </div>
        <p className="text-white font-medium">Select a proxy</p>
        <p className="text-sm text-muted mt-1 max-w-xs">
          Browse locations on the left. Pay once — credentials appear in My Proxies after checkout.
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full min-h-0">
      <div className="flex-1 overflow-y-auto p-6 space-y-5 min-h-0">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <CountryFlag code={listing.country} size={28} />
            <h3 className="text-lg font-semibold text-white">
              {listing.city ? `${listing.city}, ` : ''}
              {listing.countryName}
            </h3>
          </div>
          <p className="text-xs text-muted capitalize">{listing.type} proxy</p>
        </div>

        <div className="space-y-3">
          <div className="flex justify-between text-sm">
            <span className="text-muted">Address</span>
            <span className="text-white font-mono">{listing.maskedAddress}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted">Bandwidth</span>
            <span className="text-white">{listing.bandwidth}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted">Access</span>
            <span className="text-white">{listing.accessDays} days · one-time</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted">Billing</span>
            <span className="text-white">No auto-renew</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted">Price</span>
            <span className="text-white font-bold text-lg">{formatPrice(listing.price)}</span>
          </div>
        </div>

        <div className="rounded-xl bg-surface-hover border border-border p-4 space-y-3">
          <span className="text-xs uppercase tracking-wider text-muted font-semibold">Connection</span>
          {testError ? (
            <p className="text-xs text-red-400">{testError}</p>
          ) : testResult || testing ? (
            <ProxySignalBars
              signal={testing ? 0 : testResult!.signal}
              label={testing ? 'Testing connection…' : testResult!.label}
              latencyMs={testResult?.latencyMs}
              testing={testing}
            />
          ) : (
            <p className="text-xs text-muted">
              Run a quick test to check if this proxy is online and see response speed before you buy.
            </p>
          )}
        </div>

        <div className="rounded-xl bg-surface-hover border border-border p-3 text-xs text-muted leading-relaxed">
          Full IP, port, username, and password appear in <strong className="text-white">My Proxies</strong> after
          payment. Not working? Contact support within {PROXY_REPLACEMENT_HOURS} hours for a free replacement.
        </div>
      </div>

      <div className="shrink-0 p-6 pt-4 border-t border-border bg-surface-card space-y-2">
        <button
          type="button"
          onClick={onTest}
          disabled={testing || buying}
          className="btn-secondary w-full py-2.5 text-sm disabled:opacity-50"
        >
          {testing ? 'Testing connection…' : testResult ? 'Test again' : 'Test proxy'}
        </button>
        <button
          type="button"
          onClick={onBuy}
          disabled={buying || testing}
          className="btn-primary w-full py-3 text-sm disabled:opacity-50"
        >
          {buying ? 'Opening checkout…' : `Buy — ${formatPrice(listing.price)}`}
        </button>
      </div>
    </div>
  )
}

function AppRoutingSection({
  apps,
  purchased
}: {
  apps: AppRecord[]
  purchased: PurchasedProxyRecord[]
}) {
  const storeApps = apps.filter((a) => a.proxy_mode === 'store')
  const customApps = apps.filter((a) => a.proxy_mode === 'custom')
  const directApps = apps.filter((a) => a.proxy_mode === 'none')

  if (apps.length === 0) return null

  return (
    <section className="pt-6 border-t border-border space-y-5">
      <div>
        <h3 className="text-xs font-semibold text-muted uppercase tracking-wider">App routing</h3>
        <p className="text-xs text-muted mt-1">
          Per-app network settings on{' '}
          <Link to="/" className="text-accent-hover hover:underline">
            Dashboard
          </Link>{' '}
          → app menu → Settings
        </p>
      </div>

      {storeApps.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-white mb-2">Using purchased proxy ({storeApps.length})</h4>
          <ul className="space-y-2">
            {storeApps.map((app) => {
              const proxy = purchased.find((p) => p.id === app.proxy_purchase_id)
              return (
                <li
                  key={app.id}
                  className="flex items-center justify-between bg-surface-card border border-border rounded-xl px-4 py-3"
                >
                  <span className="text-white text-sm">{app.name}</span>
                  <span className="text-xs text-accent-hover font-mono">
                    {proxy ? `${proxy.server}:${proxy.port}` : 'Proxy assigned'}
                  </span>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {customApps.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold text-white mb-2">Your own proxy ({customApps.length})</h4>
          <ul className="space-y-2">
            {customApps.map((app) => (
              <li
                key={app.id}
                className="flex items-center justify-between bg-surface-card border border-border rounded-xl px-4 py-3"
              >
                <span className="text-white text-sm">{app.name}</span>
                <span className="text-xs text-muted font-mono">
                  {app.proxy_server}:{app.proxy_port}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div>
        <h4 className="text-sm font-semibold text-white mb-1">Direct ({directApps.length})</h4>
        <p className="text-sm text-muted">
          {directApps.length === 0
            ? 'No apps on local network IP.'
            : `${directApps.length} app${directApps.length !== 1 ? 's' : ''} on local network IP.`}
        </p>
      </div>
    </section>
  )
}

export default function ProxyStorePage() {
  const { inventory, purchased, inventoryLoading, inventoryError, fetchInventory, fetchPurchased, purchaseListing, testListing, syncFromCloud } =
    useProxyStore()
  const { apps } = useAppStore()
  const [searchParams] = useSearchParams()

  const [tab, setTab] = useState<Tab>(() => (searchParams.get('tab') === 'mine' ? 'mine' : 'shop'))
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all')
  const [countryFilter, setCountryFilter] = useState('all')
  const [citySearch, setCitySearch] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [buying, setBuying] = useState(false)
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<ProxyTestResult | null>(null)
  const [testError, setTestError] = useState<string | null>(null)
  const [message, setMessage] = useState('')
  const [reportProxy, setReportProxy] = useState<{ id: string; label: string; created_at: string | null } | null>(
    null
  )
  const fetchMyReports = useReportStore((s) => s.fetchMyReports)

  useEffect(() => {
    fetchInventory()
    fetchPurchased()
    syncFromCloud()
  }, [fetchInventory, fetchPurchased, syncFromCloud])

  useEffect(() => {
    if (tab === 'mine') void fetchMyReports()
  }, [tab, fetchMyReports])

  useEffect(() => {
    setTestResult(null)
    setTestError(null)
  }, [selectedId])

  const countries = useMemo(() => {
    const set = new Set(inventory.map((l) => l.country))
    return Array.from(set).sort()
  }, [inventory])

  const filtered = useMemo(() => {
    return inventory.filter((l) => {
      if (typeFilter !== 'all' && l.type !== typeFilter) return false
      if (countryFilter !== 'all' && l.country !== countryFilter) return false
      if (citySearch.trim()) {
        const q = citySearch.toLowerCase()
        const hay = `${l.city ?? ''} ${l.countryName}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [inventory, typeFilter, countryFilter, citySearch])

  const selected =
    filtered.find((l) => l.id === selectedId) ??
    (filtered.length > 0 ? filtered[0] : null)

  const assignedCount = (proxyId: string) => apps.filter((a) => a.proxy_purchase_id === proxyId).length

  const activeProxies = purchased.filter((p) => isProxyActive(p))
  const expiredProxies = purchased.filter((p) => !isProxyActive(p))

  const handleTest = async () => {
    if (!selected) return
    setTesting(true)
    setTestError(null)
    try {
      const result = await testListing(selected)
      setTestResult(result)
    } catch (err) {
      setTestResult(null)
      setTestError(err instanceof Error ? err.message : 'Test failed')
    } finally {
      setTesting(false)
    }
  }

  const handleBuy = async () => {
    if (!selected) return
    setBuying(true)
    setMessage('')
    try {
      await purchaseListing(selected)
      setMessage('Proxy activated! Switch to My Proxies to see your credentials.')
      setTab('mine')
    } catch (err) {
      if (err instanceof Error && err.message === 'CHECKOUT_OPENED') {
        setMessage('Complete payment in your browser, then click Sync purchases.')
      } else {
        setMessage(err instanceof Error ? err.message : 'Purchase failed.')
      }
    } finally {
      setBuying(false)
    }
  }

  const handleSync = async () => {
    setMessage('')
    await syncFromCloud()
    setMessage('Synced. Check My Proxies for your credentials.')
  }

  const handleRefresh = async () => {
    setMessage('')
    await fetchInventory()
    const err = useProxyStore.getState().inventoryError
    if (!err) {
      setMessage('Shop inventory refreshed from Webshare.')
    }
  }

  return (
    <div className="flex-1 bg-surface overflow-hidden flex flex-col">
      <div className="flex items-center justify-between px-8 py-5 border-b border-border shrink-0">
        <div>
          <h1 className="text-white text-xl font-bold">Proxy Store</h1>
          <p className="text-muted text-sm mt-0.5">
            Browse available IPs · one-time payment · {PROXY_ACCESS_DAYS}-day access · no auto-renew
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={inventoryLoading}
            className="btn-secondary text-sm disabled:opacity-50"
          >
            {inventoryLoading ? 'Refreshing…' : 'Refresh shop'}
          </button>
          <button type="button" onClick={handleSync} className="btn-secondary text-sm">
            Sync purchases
          </button>
        </div>
      </div>

      <div className="flex gap-1 px-8 pt-4 shrink-0">
        <button
          type="button"
          onClick={() => setTab('shop')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
            tab === 'shop' ? 'bg-accent/15 text-accent-hover' : 'text-muted hover:text-white'
          }`}
        >
          Shop {inventory.length > 0 && `(${inventory.length})`}
        </button>
        <button
          type="button"
          onClick={() => setTab('mine')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
            tab === 'mine' ? 'bg-accent/15 text-accent-hover' : 'text-muted hover:text-white'
          }`}
        >
          My Proxies ({activeProxies.length})
        </button>
      </div>

      {message && (
        <div className="mx-8 mt-4 px-4 py-3 rounded-xl bg-accent/10 border border-accent/30 text-accent-hover text-sm shrink-0">
          {message}
        </div>
      )}

      {tab === 'shop' ? (
        <div className="flex-1 flex flex-col min-h-0 p-8 pt-4 gap-4">
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="flex gap-1 p-1 rounded-lg bg-surface-card border border-border">
              {(['all', 'datacenter', 'residential'] as TypeFilter[]).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={`px-3 py-1.5 rounded-md text-xs capitalize transition ${
                    typeFilter === t ? 'bg-accent/20 text-white' : 'text-muted hover:text-white'
                  }`}
                >
                  {t === 'all' ? 'All types' : t}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setCountryFilter('all')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs transition ${
                  countryFilter === 'all' ? 'bg-accent/20 text-white' : 'bg-surface-card border border-border text-muted hover:text-white'
                }`}
              >
                All countries
              </button>
              {countries.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCountryFilter(c)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs transition ${
                    countryFilter === c
                      ? 'bg-accent/20 text-white'
                      : 'bg-surface-card border border-border text-muted hover:text-white'
                  }`}
                >
                  <CountryFlag code={c} size={14} />
                  {countryDisplayName(c)}
                </button>
              ))}
            </div>
            <input
              value={citySearch}
              onChange={(e) => setCitySearch(e.target.value)}
              placeholder="Search city…"
              className="input-field py-2 text-xs flex-1 min-w-[140px] max-w-xs"
            />
          </div>

          <div className="flex-1 grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-4 min-h-0">
            <div className="bg-surface-card border border-border rounded-xl overflow-hidden flex flex-col min-h-0">
              <div className="px-4 py-3 border-b border-border flex items-center justify-between shrink-0">
                <span className="text-xs font-semibold text-muted uppercase tracking-wider">Available</span>
                <span className="text-xs text-muted">{filtered.length} proxies</span>
              </div>
              <div className="flex-1 overflow-y-auto">
                {inventoryLoading ? (
                  <p className="text-sm text-muted p-6">Loading inventory from your pool…</p>
                ) : filtered.length === 0 ? (
                  <div className="p-8 text-center">
                    <p className="text-white font-medium">No proxies available</p>
                    {inventoryError ? (
                      <p className="text-sm text-red-400 mt-2">{inventoryError}</p>
                    ) : (
                      <p className="text-sm text-muted mt-1">
                        Your Webshare pool is empty or all IPs are assigned. Check Supabase secrets and refresh.
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => fetchInventory()}
                      className="btn-secondary text-xs py-2 px-4 mt-4"
                    >
                      Refresh inventory
                    </button>
                  </div>
                ) : (
                  filtered.map((listing) => (
                    <ListingRow
                      key={listing.id}
                      listing={listing}
                      selected={selected?.id === listing.id}
                      onSelect={() => setSelectedId(listing.id)}
                    />
                  ))
                )}
              </div>
            </div>

            <div className="bg-surface-card border border-border rounded-xl overflow-hidden flex flex-col min-h-0 h-full">
              <DetailPanel
                listing={selected}
                buying={buying}
                testing={testing}
                testResult={testResult}
                testError={testError}
                onBuy={handleBuy}
                onTest={handleTest}
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="flex-1 overflow-auto p-8 pt-4">
          <div className="max-w-2xl space-y-6">
            {activeProxies.length === 0 && expiredProxies.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-white font-medium">No purchased proxies yet</p>
                <p className="text-sm text-muted mt-1 mb-4">Browse the shop and buy a proxy to get started.</p>
                <button type="button" onClick={() => setTab('shop')} className="btn-primary px-6 py-2.5 text-sm">
                  Browse shop
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                {activeProxies.map((proxy) => (
                <div key={proxy.id} className="bg-surface-card border border-border rounded-xl p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <CountryFlag code={proxy.country} size={24} />
                      <div>
                        <p className="text-white font-semibold">{proxy.label}</p>
                        <p className="text-xs text-muted mt-0.5 capitalize">
                          {proxy.type} · {countryDisplayName(proxy.country)}
                          {proxy.expires_at && (
                            <> · access until {new Date(proxy.expires_at).toLocaleDateString()}</>
                          )}
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-green-500/10 text-green-400 capitalize shrink-0">
                      active
                    </span>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3">
                    <CopyField label="Host" value={proxy.server} />
                    <CopyField label="Port" value={proxy.port} />
                    <CopyField label="Username" value={proxy.username} />
                    <CopyField label="Password" value={proxy.password} />
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        setReportProxy({
                          id: proxy.id,
                          label: proxy.label,
                          created_at: proxy.created_at
                        })
                      }
                      className="btn-secondary text-[11px] py-1.5 px-3"
                    >
                      Report issue · free replacement within {PROXY_REPLACEMENT_HOURS}h
                    </button>
                  </div>

                  <p className="text-[11px] text-muted">
                    {assignedCount(proxy.id)} app{assignedCount(proxy.id) !== 1 ? 's' : ''} using this proxy · assign
                    on{' '}
                    <Link to="/" className="text-accent-hover hover:underline">
                      Dashboard
                    </Link>{' '}
                    → 🌐 → Purchased
                  </p>
                </div>
                ))}

              {expiredProxies.length > 0 && (
                <section>
                  <h3 className="text-xs font-semibold text-muted uppercase tracking-wider mb-3">
                    Expired ({expiredProxies.length})
                  </h3>
                  <div className="space-y-2">
                    {expiredProxies.map((proxy) => (
                      <div
                        key={proxy.id}
                        className="bg-surface-card border border-border rounded-xl px-4 py-3 flex items-center justify-between gap-3 opacity-70"
                      >
                        <div>
                          <p className="text-sm text-white">{proxy.label}</p>
                          <p className="text-[11px] text-muted">
                            Access ended{' '}
                            {proxy.expires_at
                              ? new Date(proxy.expires_at).toLocaleDateString()
                              : '—'}
                            · buy again in Shop
                          </p>
                        </div>
                        <button type="button" onClick={() => setTab('shop')} className="btn-secondary text-xs py-1.5 px-3 shrink-0">
                          Shop
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
            )}

            <section>
              <h3 className="text-xs font-semibold text-muted uppercase tracking-wider mb-3">Your reports</h3>
              <MyProxyReports />
            </section>

            <AppRoutingSection apps={apps} purchased={purchased} />
          </div>
        </div>
      )}

      {reportProxy && (
        <ReportProxyModal
          proxyId={reportProxy.id}
          proxyLabel={reportProxy.label}
          purchasedAt={reportProxy.created_at}
          onClose={() => setReportProxy(null)}
          onSubmitted={() => {
            void useReportStore.getState().fetchMyReports()
            setMessage('Report submitted. Check Your reports below for updates from support.')
          }}
        />
      )}
    </div>
  )
}
