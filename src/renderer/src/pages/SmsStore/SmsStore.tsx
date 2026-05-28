import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useSmsStore } from '../../store/smsStore'
import { useAuthStore } from '../../store/authStore'
import CountryFlag from '../../components/CountryFlag'
import ServiceIcon from '../../components/ServiceIcon'
import {
  creditsLabel,
  formatPrice,
  SMS_ACTIVATION_MINUTES,
  SMS_CANCEL_AFTER_MINUTES
} from '@shared/smsStore'
import { SMS_CREDIT_PACKS } from '@shared/pricing'
import type { SmsActivation } from '@shared/smsStore'

type Tab = 'credits' | 'activate' | 'active' | 'history'

const STATUS_STYLE: Record<SmsActivation['status'], string> = {
  completed: 'text-green-400 bg-green-500/10',
  cancelled: 'text-amber-400 bg-amber-500/10',
  expired: 'text-muted bg-surface-hover',
  pending: 'text-accent-hover bg-accent/10'
}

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
        <code className="flex-1 text-sm font-mono text-white bg-surface-hover px-2.5 py-2 rounded-lg truncate">
          {value}
        </code>
        <button type="button" onClick={copy} className="btn-secondary text-[10px] px-2.5 py-1.5 shrink-0">
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
    </div>
  )
}

function useCountdown(expiresAt: string) {
  const [remaining, setRemaining] = useState(() => Math.max(0, new Date(expiresAt).getTime() - Date.now()))
  useEffect(() => {
    const id = window.setInterval(() => {
      setRemaining(Math.max(0, new Date(expiresAt).getTime() - Date.now()))
    }, 1000)
    return () => clearInterval(id)
  }, [expiresAt])
  const mins = Math.floor(remaining / 60000)
  const secs = Math.floor((remaining % 60000) / 1000)
  return { label: `${mins}:${secs.toString().padStart(2, '0')}` }
}

function ActivationCard({
  activation,
  onCancel,
  cancelling
}: {
  activation: SmsActivation
  onCancel: (id: string) => void
  cancelling: boolean
}) {
  const { label: timer } = useCountdown(activation.expires_at)
  const canCancel =
    activation.status === 'pending' &&
    !activation.sms_code &&
    Date.now() >= new Date(activation.cancel_available_at).getTime()

  return (
    <div
      className={`rounded-xl border bg-surface-card p-4 space-y-3 ${
        activation.sms_code ? 'border-green-500/40 shadow-[0_0_0_1px_rgba(74,222,128,0.15)]' : 'border-border'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <ServiceIcon serviceId={activation.service} name={activation.service_name} size={28} />
          <div className="min-w-0">
            <p className="text-white font-semibold">{activation.service_name}</p>
            <p className="text-xs text-muted mt-0.5 flex items-center gap-1.5">
              <CountryFlag code={activation.country} size={14} />
              {activation.country_name} · {creditsLabel(activation.credits_charged)}
            </p>
          </div>
        </div>
        {activation.status === 'pending' && (
          <span className="text-xs font-mono text-accent-hover shrink-0">{timer}</span>
        )}
      </div>
      {activation.phone && <CopyField label="Phone number" value={activation.phone} />}
      {activation.sms_code ? (
        <div className="space-y-1">
          <p className="text-xs text-green-400 font-medium">Code received</p>
          <CopyField label="Verification code" value={activation.sms_code} />
        </div>
      ) : activation.status === 'pending' ? (
        <p className="text-sm text-muted animate-pulse">Waiting for SMS…</p>
      ) : null}
      {activation.status === 'pending' && !activation.sms_code && (
        <div className="flex items-center justify-between gap-3 pt-1">
          <p className="text-[11px] text-muted">Cancel after {SMS_CANCEL_AFTER_MINUTES} min if no code</p>
          <button
            type="button"
            disabled={!canCancel || cancelling}
            onClick={() => onCancel(activation.id)}
            className="btn-secondary text-xs px-3 py-1.5 disabled:opacity-40"
          >
            {cancelling ? 'Cancelling…' : 'Cancel & refund'}
          </button>
        </div>
      )}
    </div>
  )
}

function ListRow({
  selected,
  onClick,
  children
}: {
  selected: boolean
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full text-left px-4 py-3 border-b border-border transition ${
        selected
          ? 'bg-accent/10 border-l-2 border-l-accent'
          : 'hover:bg-surface-hover border-l-2 border-l-transparent'
      }`}
    >
      {children}
    </button>
  )
}

export default function SmsStorePage() {
  const { user, isConfigured } = useAuthStore()
  const store = useSmsStore()
  const [tab, setTab] = useState<Tab>('activate')
  const [localError, setLocalError] = useState('')
  const [message, setMessage] = useState('')
  const [buyingPack, setBuyingPack] = useState<string | null>(null)
  const [cancellingId, setCancellingId] = useState<string | null>(null)
  const [serviceSearch, setServiceSearch] = useState('')
  const [countrySearch, setCountrySearch] = useState('')
  const prevCodes = useRef<Set<string>>(new Set())

  const bestValuePackId = useMemo(() => {
    let best = SMS_CREDIT_PACKS[0].id
    let lowest = Infinity
    for (const pack of SMS_CREDIT_PACKS) {
      const per = pack.price / pack.credits
      if (per < lowest) {
        lowest = per
        best = pack.id
      }
    }
    return best
  }, [])

  useEffect(() => {
    void store.fetchWalletAndServices()
    void store.pollActivations()
    void store.fetchHistory()
  }, [])

  const pending = useMemo(
    () => store.activations.filter((a) => a.status === 'pending'),
    [store.activations]
  )

  useEffect(() => {
    if (pending.length === 0 && tab !== 'active') return
    const id = window.setInterval(() => void store.pollActivations(), 4000)
    return () => clearInterval(id)
  }, [pending.length, tab, store.pollActivations])

  useEffect(() => {
    for (const a of pending) {
      if (a.sms_code && !prevCodes.current.has(a.id)) {
        prevCodes.current.add(a.id)
        setMessage(`Verification code received for ${a.service_name}.`)
        setTab('active')
      }
    }
  }, [pending])

  useEffect(() => {
    if (!message.includes('Complete payment')) return
    const id = window.setInterval(() => void store.fetchWalletBalance(), 5000)
    const stop = window.setTimeout(() => clearInterval(id), 120_000)
    return () => {
      clearInterval(id)
      clearTimeout(stop)
    }
  }, [message, store.fetchWalletBalance])

  const filteredServices = useMemo(() => {
    const q = serviceSearch.trim().toLowerCase()
    if (!q) return store.services
    return store.services.filter((s) => s.name.toLowerCase().includes(q) || s.id.includes(q))
  }, [store.services, serviceSearch])

  const filteredCountries = useMemo(() => {
    const q = countrySearch.trim().toLowerCase()
    if (!q) return store.countries
    return store.countries.filter(
      (c) => c.countryName.toLowerCase().includes(q) || c.country.toLowerCase().includes(q)
    )
  }, [store.countries, countrySearch])

  const insufficientCredits =
    store.selectedCountry != null && store.walletBalance < store.selectedCountry.credits

  const handleBuyPack = async (packId: string) => {
    setBuyingPack(packId)
    setLocalError('')
    setMessage('')
    try {
      await store.purchaseCreditPack(packId)
    } catch (err) {
      if (err instanceof Error && err.message === 'CHECKOUT_OPENED') {
        setMessage('Complete payment in your browser, then click Refresh credits.')
      } else if (err instanceof Error) {
        setLocalError(err.message)
      }
    } finally {
      setBuyingPack(null)
    }
  }

  const handleActivate = async () => {
    setLocalError('')
    setMessage('')
    try {
      await store.activateNumber()
      setTab('active')
      setMessage('Number assigned — waiting for SMS code.')
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Activation failed')
    }
  }

  const handleCancel = async (id: string) => {
    setCancellingId(id)
    setLocalError('')
    try {
      await store.cancelActivation(id)
      setMessage('Activation cancelled — credits refunded.')
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Cancel failed')
    } finally {
      setCancellingId(null)
    }
  }

  const handleRefreshCredits = async () => {
    setMessage('')
    await store.fetchWalletBalance()
    setMessage('Credits refreshed.')
  }

  if (isConfigured && !user) {
    return (
      <div className="flex-1 flex items-center justify-center bg-surface p-8">
        <div className="text-center max-w-sm">
          <p className="text-white font-semibold">Sign in to use SMS Store</p>
          <Link to="/login" className="inline-block mt-4 btn-primary px-4 py-2 text-sm">
            Sign in
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-surface">
      <header className="px-6 py-5 border-b border-border flex items-center justify-between gap-4 shrink-0">
        <div>
          <h1 className="text-xl font-bold text-white">SMS Store</h1>
          <p className="text-sm text-muted mt-0.5">Buy credits · Activate numbers · Receive OTP codes</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="rounded-xl px-4 py-2 bg-surface-card border border-border flex items-center gap-2">
            <span className="text-[10px] uppercase tracking-wider text-muted">Credits</span>
            <span className="text-lg font-bold text-white">{store.walletBalance}</span>
          </div>
          <button
            type="button"
            onClick={() => void handleRefreshCredits()}
            disabled={store.loading}
            className="btn-secondary text-xs px-3 py-2 disabled:opacity-50"
          >
            {store.loading ? 'Refreshing…' : 'Refresh credits'}
          </button>
        </div>
      </header>

      <div className="px-6 pt-4 flex gap-2 border-b border-border shrink-0">
        {(['credits', 'activate', 'active', 'history'] as Tab[]).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm font-medium capitalize rounded-t-lg transition ${
              tab === t
                ? 'bg-surface-card text-white border border-border border-b-transparent -mb-px'
                : 'text-muted hover:text-white'
            }`}
          >
            {t === 'active' ? `Active${pending.length ? ` (${pending.length})` : ''}` : t}
          </button>
        ))}
      </div>

      {message && !localError && !store.error && (
        <div className="mx-6 mt-4 bg-green-500/10 border border-green-500/30 text-green-400 rounded-lg p-3 text-sm">
          {message}
        </div>
      )}

      {(store.error || localError) && (
        <div className="mx-6 mt-4 bg-red-500/10 border border-red-500/30 text-red-400 rounded-lg p-3 text-sm">
          {localError || store.error}
        </div>
      )}

      <div className="flex-1 overflow-auto p-6">
        {tab === 'credits' && (
          <div className="max-w-3xl grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SMS_CREDIT_PACKS.map((pack) => (
              <div
                key={pack.id}
                className={`rounded-xl border bg-surface-card p-5 relative ${
                  pack.id === bestValuePackId ? 'border-accent/50' : 'border-border'
                }`}
              >
                {pack.id === bestValuePackId && (
                  <span className="absolute top-3 right-3 text-[10px] font-semibold uppercase tracking-wider text-accent-hover bg-accent/10 px-2 py-0.5 rounded-full">
                    Best value
                  </span>
                )}
                <p className="text-2xl font-bold text-white">{pack.credits}</p>
                <p className="text-sm text-muted">SMS credits</p>
                <p className="text-xl font-semibold text-white mt-3">{formatPrice(pack.price)}</p>
                <button
                  type="button"
                  disabled={buyingPack === pack.id}
                  onClick={() => void handleBuyPack(pack.id)}
                  className="btn-primary w-full mt-4 py-2.5 text-sm disabled:opacity-50"
                >
                  {buyingPack === pack.id ? 'Opening checkout…' : 'Buy credits'}
                </button>
              </div>
            ))}
          </div>
        )}

        {tab === 'activate' && (
          <div className="grid lg:grid-cols-3 gap-4 min-h-[420px]">
            <div className="rounded-xl border border-border bg-surface-card overflow-hidden flex flex-col">
              <div className="px-4 py-3 border-b border-border space-y-2 shrink-0">
                <p className="text-xs font-semibold uppercase text-muted">Service</p>
                <input
                  value={serviceSearch}
                  onChange={(e) => setServiceSearch(e.target.value)}
                  placeholder="Search services…"
                  className="input-field py-1.5 text-xs w-full"
                />
              </div>
              <div className="flex-1 overflow-auto max-h-[480px]">
                {store.servicesLoading ? (
                  <p className="p-4 text-sm text-muted">Loading full 5sim catalog… first load may take a few seconds.</p>
                ) : filteredServices.length === 0 ? (
                  <p className="p-4 text-sm text-muted">
                    {store.services.length === 0
                      ? 'No services available. Check server configuration.'
                      : 'No services match your search.'}
                  </p>
                ) : (
                  filteredServices.map((s) => (
                    <ListRow
                      key={s.id}
                      selected={store.selectedService?.id === s.id}
                      onClick={() => store.selectService(s)}
                    >
                      <div className="flex items-center gap-2.5">
                        <ServiceIcon serviceId={s.id} name={s.name} size={24} />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-white">{s.name}</p>
                          <p className="text-[11px] text-muted">
                            {s.stock.toLocaleString()} · from {creditsLabel(s.credits)}
                          </p>
                        </div>
                      </div>
                    </ListRow>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-xl border border-border bg-surface-card overflow-hidden flex flex-col">
              <div className="px-4 py-3 border-b border-border space-y-2 shrink-0">
                <p className="text-xs font-semibold uppercase text-muted">Country</p>
                <input
                  value={countrySearch}
                  onChange={(e) => setCountrySearch(e.target.value)}
                  placeholder="Search countries…"
                  className="input-field py-1.5 text-xs w-full"
                  disabled={!store.selectedService}
                />
              </div>
              <div className="flex-1 overflow-auto max-h-[480px]">
                {!store.selectedService ? (
                  <p className="p-4 text-sm text-muted">Select a service first</p>
                ) : store.countriesLoading ? (
                  <p className="p-4 text-sm text-muted">Loading countries…</p>
                ) : filteredCountries.length === 0 ? (
                  <p className="p-4 text-sm text-muted">No countries match your search.</p>
                ) : (
                  filteredCountries.map((c) => (
                    <ListRow
                      key={c.country}
                      selected={store.selectedCountry?.country === c.country}
                      onClick={() => store.selectCountry(c)}
                    >
                      <div className="flex items-center gap-2.5">
                        <CountryFlag code={c.country} size={22} />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-white">{c.countryName}</p>
                          <p className="text-[11px] text-muted">
                            {creditsLabel(c.credits)} · {c.stock.toLocaleString()} left
                          </p>
                        </div>
                      </div>
                    </ListRow>
                  ))
                )}
              </div>
            </div>

            <div className="rounded-xl border border-border bg-surface-card p-5 flex flex-col">
              {store.selectedService && store.selectedCountry ? (
                <>
                  <div className="flex items-center gap-3">
                    <ServiceIcon
                      serviceId={store.selectedService.id}
                      name={store.selectedService.name}
                      size={36}
                    />
                    <div>
                      <p className="text-white font-semibold">{store.selectedService.name}</p>
                      <p className="text-sm text-muted mt-0.5 flex items-center gap-1.5">
                        <CountryFlag code={store.selectedCountry.country} size={16} />
                        {store.selectedCountry.countryName}
                      </p>
                    </div>
                  </div>
                  <p className="text-2xl font-bold text-white mt-5">{creditsLabel(store.selectedCountry.credits)}</p>
                  <p className="text-xs text-muted mt-2">{SMS_ACTIVATION_MINUTES} minutes to receive SMS</p>

                  {insufficientCredits ? (
                    <div className="mt-4 rounded-lg bg-amber-500/10 border border-amber-500/30 p-3 space-y-2">
                      <p className="text-xs text-amber-300">
                        Need {store.selectedCountry.credits} credits — you have {store.walletBalance}.
                      </p>
                      <button
                        type="button"
                        onClick={() => setTab('credits')}
                        className="btn-primary w-full py-2 text-sm"
                      >
                        Buy credits
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={store.activating}
                      onClick={() => void handleActivate()}
                      className="btn-primary w-full mt-6 py-3 disabled:opacity-50"
                    >
                      {store.activating ? 'Getting number…' : 'Get number'}
                    </button>
                  )}
                </>
              ) : (
                <div className="flex flex-col items-center justify-center flex-1 text-center py-8">
                  <div className="w-14 h-14 rounded-2xl bg-surface-hover flex items-center justify-center text-2xl mb-4">
                    ✉
                  </div>
                  <p className="text-white font-medium">Select service & country</p>
                  <p className="text-sm text-muted mt-1 max-w-xs">
                    Pick an app and country on the left. Credits are deducted when you get a number.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'active' && (
          <div className="max-w-xl space-y-4">
            {pending.length === 0 ? (
              <div className="text-center py-16">
                <p className="text-white font-medium">No active numbers</p>
                <p className="text-sm text-muted mt-1 mb-4">Activate a number to receive OTP codes here.</p>
                <button type="button" onClick={() => setTab('activate')} className="btn-primary px-6 py-2.5 text-sm">
                  Activate number
                </button>
              </div>
            ) : (
              pending.map((a) => (
                <ActivationCard
                  key={a.id}
                  activation={a}
                  cancelling={cancellingId === a.id}
                  onCancel={(id) => void handleCancel(id)}
                />
              ))
            )}
          </div>
        )}

        {tab === 'history' && (
          <div className="max-w-3xl space-y-3">
            {store.history.length === 0 ? (
              <p className="text-sm text-muted">No history yet.</p>
            ) : (
              store.history.map((a) => (
                <div
                  key={a.id}
                  className="rounded-xl border border-border bg-surface-card px-4 py-3 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <ServiceIcon serviceId={a.service} name={a.service_name} size={28} />
                    <div className="min-w-0">
                      <p className="text-sm text-white flex items-center gap-1.5">
                        {a.service_name}
                        <span className="text-muted">·</span>
                        <CountryFlag code={a.country} size={14} />
                        <span className="truncate">{a.country_name}</span>
                      </p>
                      <p className="text-xs text-muted mt-0.5">
                        {a.phone ?? '—'}
                        {a.sms_code ? ` · code ${a.sms_code}` : ''}
                        {' · '}
                        {creditsLabel(a.credits_charged)}
                        {' · '}
                        {new Date(a.created_at).toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full capitalize shrink-0 ${STATUS_STYLE[a.status]}`}
                  >
                    {a.status}
                  </span>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  )
}
