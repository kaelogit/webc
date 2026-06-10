import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import type { AppRecord } from '../env'
import { useAppStore } from '../store/appStore'
import { useProxyStore } from '../store/proxyStore'
import { STARTUP_MODES, EXTERNAL_LINK_POLICIES } from '@shared/appSettings'
import { getWindowPresetLabel } from '@shared/windowPresets'
import { toast } from '../store/toastStore'
import Modal from './Modal'

type Section = 'general' | 'network' | 'links' | 'storage'

interface AppSettingsModalProps {
  app: AppRecord
  onClose: () => void
  onChangeDisplay?: (app: AppRecord) => void
  onConfigureLock?: (app: AppRecord) => void
}

export default function AppSettingsModal({
  app,
  onClose,
  onChangeDisplay,
  onConfigureLock
}: AppSettingsModalProps) {
  const { updateProxy, updateSettings } = useAppStore()
  const { purchased, fetchPurchased } = useProxyStore()
  const [section, setSection] = useState<Section>('general')
  const [startupMode, setStartupMode] = useState(app.startup_mode ?? 'restore')
  const [homeUrl, setHomeUrl] = useState(app.url)
  const [linkPolicy, setLinkPolicy] = useState(app.external_link_policy ?? 'new_tab')
  const [mode, setMode] = useState<'none' | 'custom' | 'store'>(app.proxy_mode)
  const [server, setServer] = useState(app.proxy_server ?? '')
  const [port, setPort] = useState(app.proxy_port ?? '')
  const [username, setUsername] = useState(app.proxy_username ?? '')
  const [password, setPassword] = useState(app.proxy_password ?? '')
  const [purchaseId, setPurchaseId] = useState(app.proxy_purchase_id ?? '')
  const [backgroundNotify, setBackgroundNotify] = useState(app.background_notify ?? true)
  const [saving, setSaving] = useState(false)
  const [clearing, setClearing] = useState<string | null>(null)

  useEffect(() => {
    fetchPurchased()
  }, [fetchPurchased])

  useEffect(() => {
    setStartupMode(app.startup_mode ?? 'restore')
    setHomeUrl(app.url)
    setLinkPolicy(app.external_link_policy ?? 'new_tab')
    setMode(app.proxy_mode)
    setServer(app.proxy_server ?? '')
    setPort(app.proxy_port ?? '')
    setUsername(app.proxy_username ?? '')
    setPassword(app.proxy_password ?? '')
    setPurchaseId(app.proxy_purchase_id ?? '')
    setBackgroundNotify(app.background_notify ?? true)
  }, [app])

  const saveGeneral = async () => {
    setSaving(true)
    try {
      await updateSettings({
        appId: app.id,
        startup_mode: startupMode,
        url: homeUrl.trim() || app.url,
        background_notify: backgroundNotify
      })
      toast.success('General settings saved')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  const saveNetwork = async () => {
    setSaving(true)
    try {
      await updateProxy({
        id: app.id,
        mode,
        server: mode === 'custom' ? server : undefined,
        port: mode === 'custom' ? port : undefined,
        username: mode === 'custom' ? username : undefined,
        password: mode === 'custom' ? password : undefined,
        purchaseId: mode === 'store' ? purchaseId : undefined
      })
      toast.success('Network settings saved')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  const saveLinks = async () => {
    setSaving(true)
    try {
      await updateSettings({ appId: app.id, external_link_policy: linkPolicy })
      toast.success('Link rules saved — reopen the app to apply')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  const clearStorage = async (scope: 'cache' | 'cookies' | 'storage' | 'all') => {
    setClearing(scope)
    try {
      await window.webcell.apps.clearStorage({ appId: app.id, scope })
      toast.success(`${scope} cleared. Reload the app window.`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Clear failed')
    } finally {
      setClearing(null)
    }
  }

  const NAV: { id: Section; label: string }[] = [
    { id: 'general', label: 'General' },
    { id: 'network', label: 'Network' },
    { id: 'links', label: 'Link rules' },
    { id: 'storage', label: 'Storage' }
  ]

  return (
    <Modal
      title="App settings"
      onClose={onClose}
      size="xl"
      hideHeader
      contentClassName="p-0 flex overflow-hidden min-h-[420px]"
      panelClassName="max-h-[90vh]"
    >
      <aside className="w-44 shrink-0 border-r border-border p-3 space-y-1">
        <p className="text-[10px] uppercase tracking-wider text-muted px-2 py-1">{app.name}</p>
        {NAV.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setSection(item.id)}
            className={`w-full text-left px-3 py-2 rounded-lg text-xs transition ${
              section === item.id
                ? 'bg-accent/10 text-accent-hover'
                : 'text-muted hover:text-white hover:bg-surface-hover'
            }`}
          >
            {item.label}
          </button>
        ))}
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <div className="flex items-center justify-between px-5 py-4 border-b border-border shrink-0">
          <h2 className="text-white font-semibold">App settings</h2>
          <button onClick={onClose} className="btn-icon">
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-auto p-5 space-y-4">

            {section === 'general' && (
              <>
                <div>
                  <label className="text-xs text-muted uppercase tracking-wider">Home page URL</label>
                  <input
                    value={homeUrl}
                    onChange={(e) => setHomeUrl(e.target.value)}
                    className="input-field mt-2 w-full font-mono text-xs"
                  />
                </div>
                <div>
                  <p className="text-xs text-muted uppercase tracking-wider mb-2">On startup</p>
                  <div className="space-y-2">
                    {STARTUP_MODES.map((option) => (
                      <label
                        key={option.id}
                        className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition ${
                          startupMode === option.id ? 'border-accent/40 bg-accent/5' : 'border-border'
                        }`}
                      >
                        <input
                          type="radio"
                          name="startup"
                          checked={startupMode === option.id}
                          onChange={() => setStartupMode(option.id)}
                          className="mt-1"
                        />
                        <span>
                          <span className="text-white text-sm block">{option.label}</span>
                          <span className="text-muted text-xs">{option.description}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
                <label className="flex items-start gap-3 p-3 rounded-xl border border-border cursor-pointer">
                  <input
                    type="checkbox"
                    checked={backgroundNotify}
                    onChange={(e) => setBackgroundNotify(e.target.checked)}
                    className="mt-1"
                  />
                  <span>
                    <span className="text-white text-sm block">Background notifications</span>
                    <span className="text-muted text-xs leading-relaxed">
                      Keep this app logged in when the window is closed so WebCell can show alerts and badge counts.
                    </span>
                  </span>
                </label>
                <div className="flex flex-wrap gap-2 pt-2">
                  <button type="button" onClick={() => void saveGeneral()} disabled={saving} className="btn-primary text-xs py-2">
                    {saving ? 'Saving…' : 'Save general'}
                  </button>
                  {onChangeDisplay && (
                    <button type="button" onClick={() => onChangeDisplay(app)} className="btn-secondary text-xs py-2">
                      Display · {getWindowPresetLabel(app.window_preset)}
                    </button>
                  )}
                  {onConfigureLock && (
                    <button type="button" onClick={() => onConfigureLock(app)} className="btn-secondary text-xs py-2">
                      {app.lock_pin_hash ? 'Change app lock' : 'Set app lock'}
                    </button>
                  )}
                </div>
              </>
            )}

            {section === 'network' && (
              <>
                <div className="grid grid-cols-3 gap-1.5 p-1 bg-surface-hover rounded-lg border border-border">
                  {(['none', 'custom', 'store'] as const).map((option) => (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setMode(option)}
                      className={`py-2 text-[11px] font-medium rounded-md transition ${
                        mode === option ? 'bg-accent/15 text-white' : 'text-muted hover:text-white'
                      }`}
                    >
                      {option === 'none' ? 'Direct' : option === 'custom' ? 'Your proxy' : 'Purchased'}
                    </button>
                  ))}
                </div>

                {mode === 'none' && (
                  <p className="text-xs text-muted">Uses your local IP. Session stays isolated from other apps.</p>
                )}

                {mode === 'custom' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-4 gap-3">
                      <input
                        value={server}
                        onChange={(e) => setServer(e.target.value)}
                        placeholder="Server"
                        className="input-field col-span-3 text-xs"
                      />
                      <input
                        value={port}
                        onChange={(e) => setPort(e.target.value)}
                        placeholder="Port"
                        className="input-field text-xs"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <input
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        placeholder="Username"
                        className="input-field text-xs"
                      />
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Password"
                        className="input-field text-xs"
                      />
                    </div>
                  </div>
                )}

                {mode === 'store' && (
                  <div>
                    {purchased.length === 0 ? (
                      <p className="text-xs text-muted">
                        No purchased proxies.{' '}
                        <Link to="/proxy-store" onClick={onClose} className="text-accent-hover hover:underline">
                          Browse Proxy Store
                        </Link>
                      </p>
                    ) : (
                      <select
                        value={purchaseId}
                        onChange={(e) => setPurchaseId(e.target.value)}
                        className="input-field w-full text-xs"
                      >
                        <option value="">Choose proxy…</option>
                        {purchased.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.label} — {p.server}:{p.port}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                )}

                <button type="button" onClick={() => void saveNetwork()} disabled={saving} className="btn-primary text-xs py-2">
                  {saving ? 'Saving…' : 'Save network'}
                </button>
              </>
            )}

            {section === 'links' && (
              <>
                <p className="text-sm text-muted">Choose what happens when you click links to other websites.</p>
                <div className="space-y-2">
                  {EXTERNAL_LINK_POLICIES.map((option) => (
                    <label
                      key={option.id}
                      className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition ${
                        linkPolicy === option.id ? 'border-accent/40 bg-accent/5' : 'border-border'
                      }`}
                    >
                      <input
                        type="radio"
                        name="links"
                        checked={linkPolicy === option.id}
                        onChange={() => setLinkPolicy(option.id)}
                        className="mt-1"
                      />
                      <span>
                        <span className="text-white text-sm block">{option.label}</span>
                        <span className="text-muted text-xs">{option.description}</span>
                      </span>
                    </label>
                  ))}
                </div>
                <button type="button" onClick={() => void saveLinks()} disabled={saving} className="btn-primary text-xs py-2">
                  {saving ? 'Saving…' : 'Save link rules'}
                </button>
              </>
            )}

            {section === 'storage' && (
              <>
                <p className="text-sm text-muted">
                  Clear this app&apos;s isolated browser data. Other apps are not affected.
                </p>
                <div className="flex flex-wrap gap-2">
                  {(['cache', 'cookies', 'storage', 'all'] as const).map((scope) => (
                    <button
                      key={scope}
                      type="button"
                      disabled={clearing === scope}
                      onClick={() => void clearStorage(scope)}
                      className="btn-secondary text-xs py-2 capitalize"
                    >
                      {clearing === scope ? '…' : `Clear ${scope}`}
                    </button>
                  ))}
                </div>
              </>
            )}
        </div>
      </div>
    </Modal>
  )
}
