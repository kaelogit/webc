import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'
import { useSubscriptionStore } from '../../store/subscriptionStore'
import { useAppStore } from '../../store/appStore'
import { useThemeStore } from '../../store/themeStore'
import { usePreferencesStore } from '../../store/preferencesStore'
import { THEMES, LIGHT_THEME_IDS, DARK_THEME_IDS, type ThemeId } from '@shared/themes'
import { SEARCH_ENGINES } from '@shared/preferences'
import { toast } from '../../store/toastStore'
import { UI_COPY } from '@shared/uiCopy'
import { isMicrosoftStoreBuild } from '@shared/storeBuild'
import { MS_STORE_UPDATE_URL } from '@shared/storeProduct'

type Section = 'general' | 'appearance' | 'downloads' | 'sync' | 'system' | 'storage' | 'about'

const NAV: { id: Section; label: string; icon: string }[] = [
  { id: 'general', label: 'General', icon: '⚙' },
  { id: 'appearance', label: 'Appearance', icon: '🎨' },
  { id: 'downloads', label: 'Downloads', icon: '⬇' },
  { id: 'sync', label: 'Sync', icon: '☁' },
  { id: 'system', label: 'System', icon: '🖥' },
  { id: 'storage', label: 'Storage', icon: '🗂' },
  { id: 'about', label: 'About', icon: 'ℹ' }
]

function Toggle({
  checked,
  onChange,
  label,
  description,
  disabled
}: {
  checked: boolean
  onChange: (value: boolean) => void
  label: string
  description?: string
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="w-full flex items-start justify-between gap-4 cursor-pointer py-1 text-left disabled:opacity-50"
    >
      <span>
        <span className="text-white text-sm block">{label}</span>
        {description && <span className="text-muted text-xs mt-0.5 block">{description}</span>}
      </span>
      <span
        aria-hidden
        className={`relative w-11 h-6 rounded-full shrink-0 transition-colors ${checked ? 'bg-accent' : 'bg-surface-hover'}`}
      >
        <span
          className="absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform duration-200"
          style={{ transform: checked ? 'translateX(20px)' : 'translateX(0)' }}
        />
      </span>
    </button>
  )
}

function SettingCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="glass-panel p-5">
      <h2 className="text-white text-sm font-semibold mb-4">{title}</h2>
      <div className="space-y-4">{children}</div>
    </section>
  )
}

function ThemeSwatch({
  theme,
  active,
  onSelect
}: {
  theme: (typeof THEMES)[number]
  active: boolean
  onSelect: () => void
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`theme-swatch p-3 text-left ${active ? 'theme-swatch-active' : 'border-border'}`}
    >
      <div className="flex gap-1 mb-2">
        {theme.preview.map((color, i) => (
          <div
            key={i}
            className="h-6 flex-1 rounded-md first:rounded-l-lg last:rounded-r-lg border border-black/5"
            style={{ backgroundColor: color }}
          />
        ))}
      </div>
      <p className="text-white text-xs font-semibold">{theme.label}</p>
      <p className="text-muted text-[10px] mt-0.5">{theme.description}</p>
    </button>
  )
}

export default function SettingsPage() {
  const { isConfigured } = useAuthStore()
  const { fetchSubscription } = useSubscriptionStore()
  const { syncWithCloud, apps, fetchApps } = useAppStore()
  const { theme, setTheme } = useThemeStore()
  const { prefs, loaded, load, update, pickDownloadFolder } = usePreferencesStore()
  const [section, setSection] = useState<Section>('general')
  const [appVersion, setAppVersion] = useState('…')
  const [updateChecking, setUpdateChecking] = useState(false)
  const [clearing, setClearing] = useState<string | null>(null)
  const [savingPref, setSavingPref] = useState(false)

  useEffect(() => {
    void load()
    void fetchApps()
    void window.webcell.app.getVersion().then(setAppVersion)
  }, [load, fetchApps])

  const handleCheckUpdates = async () => {
    setUpdateChecking(true)
    try {
      const state = await window.webcell.updates.check()
      if (state.phase === 'available' || state.phase === 'ready') {
        toast.success(`Update available: v${state.latestVersion}`)
      } else if (state.phase === 'not-available') {
        toast.success('You are on the latest version.')
      } else if (state.phase === 'error') {
        toast.error(state.error ?? 'Update check failed')
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Update check failed')
    } finally {
      setUpdateChecking(false)
    }
  }

  const savePref = async (updates: Parameters<typeof update>[0]) => {
    setSavingPref(true)
    try {
      await update(updates)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save setting')
    } finally {
      setSavingPref(false)
    }
  }

  const handleClear = async (appId: string, scope: 'cache' | 'cookies' | 'storage' | 'all') => {
    setClearing(`${appId}-${scope}`)
    try {
      await window.webcell.apps.clearStorage({ appId, scope })
      toast.success('Storage cleared. Reload the app window to see changes.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not clear storage')
    } finally {
      setClearing(null)
    }
  }

  if (!loaded || !prefs) {
    return (
      <div className="flex-1 bg-surface flex items-center justify-center text-muted text-sm">
        Loading settings…
      </div>
    )
  }

  return (
    <div className="flex-1 bg-surface overflow-hidden flex">
      <aside className="w-56 shrink-0 border-r border-border p-4 space-y-1 overflow-auto">
        {NAV.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setSection(item.id)}
            className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm transition ${
              section === item.id
                ? 'bg-accent/10 text-accent-hover border border-accent/20'
                : 'text-muted hover:text-white hover:bg-surface-hover border border-transparent'
            }`}
          >
            <span className="w-5 text-center">{item.icon}</span>
            {item.label}
          </button>
        ))}
      </aside>

      <div className="flex-1 overflow-auto">
        <div className="page-header">
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">WebCell preferences and app data</p>
        </div>

        <div className="p-8 max-w-2xl space-y-6">
          {section === 'general' && (
            <>
              <SettingCard title="Search">
                <label className="block">
                  <span className="text-muted text-xs">Search engine for the app URL bar</span>
                  <select
                    value={prefs.searchEngine}
                    onChange={(e) => void savePref({ searchEngine: e.target.value as typeof prefs.searchEngine })}
                    className="input-field mt-2 w-full"
                  >
                    {SEARCH_ENGINES.map((engine) => (
                      <option key={engine.id} value={engine.id}>
                        {engine.label}
                      </option>
                    ))}
                  </select>
                </label>
              </SettingCard>
              <SettingCard title="Spell check">
                <Toggle
                  checked={prefs.spellCheck}
                  onChange={(spellCheck) => void savePref({ spellCheck })}
                  disabled={savingPref}
                  label="Spell check"
                  description="Underline misspelled words in app windows"
                />
              </SettingCard>
              <SettingCard title="Per-app settings">
                <p className="text-sm text-muted">
                  Startup mode, link rules, network, and storage are configured per app — open an app on the{' '}
                  <Link to="/" className="text-accent-hover hover:underline">
                    Dashboard
                  </Link>{' '}
                  → ☰ → Settings.
                </p>
              </SettingCard>
            </>
          )}

          {section === 'appearance' && (
            <div className="space-y-6">
              <SettingCard title="Light themes">
                <p className="text-muted text-xs mb-4">Bright backgrounds for daytime use</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {THEMES.filter((t) => LIGHT_THEME_IDS.includes(t.id)).map((t) => (
                    <ThemeSwatch key={t.id} theme={t} active={theme === t.id} onSelect={() => setTheme(t.id)} />
                  ))}
                </div>
              </SettingCard>
              <SettingCard title="Dark themes">
                <p className="text-muted text-xs mb-4">Low-light backgrounds with colored accents</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {THEMES.filter((t) => DARK_THEME_IDS.includes(t.id)).map((t) => (
                    <ThemeSwatch key={t.id} theme={t} active={theme === t.id} onSelect={() => setTheme(t.id)} />
                  ))}
                </div>
              </SettingCard>
            </div>
          )}

          {section === 'downloads' && (
            <SettingCard title="Downloads">
              <div>
                <p className="text-muted text-xs mb-1">Download location</p>
                <div className="flex gap-2">
                  <code className="flex-1 text-xs font-mono text-white bg-surface-hover px-3 py-2 rounded-lg truncate">
                    {prefs.downloadPath}
                  </code>
                  <button type="button" onClick={() => void pickDownloadFolder()} className="btn-secondary text-xs shrink-0">
                    Change
                  </button>
                </div>
              </div>
              <Toggle
                checked={prefs.askDownloadLocation}
                onChange={(askDownloadLocation) => void savePref({ askDownloadLocation })}
                disabled={savingPref}
                label="Ask where to save each file before downloading"
              />
            </SettingCard>
          )}

          {section === 'sync' && (
            <SettingCard title="Cloud sync">
              <Toggle
                checked={prefs.autoSync}
                onChange={(autoSync) => void savePref({ autoSync })}
                disabled={savingPref}
                label="Sync automatically when signed in"
                description="Keep apps, spaces, and proxies backed up to the cloud"
              />
              {isConfigured && (
                <div className="flex gap-2 pt-2">
                  <button onClick={() => syncWithCloud()} className="btn-primary text-xs py-2">
                    Sync now
                  </button>
                  <button onClick={() => fetchSubscription()} className="btn-secondary text-xs py-2">
                    Refresh plan
                  </button>
                </div>
              )}
            </SettingCard>
          )}

          {section === 'system' && (
            <SettingCard title="System">
              <Toggle
                checked={prefs.launchAtLogin}
                onChange={(launchAtLogin) => void savePref({ launchAtLogin })}
                disabled={savingPref}
                label="Launch WebCell at Windows login"
              />
              <Toggle
                checked={prefs.backgroundNotifications}
                onChange={(backgroundNotifications) => void savePref({ backgroundNotifications })}
                disabled={savingPref}
                label={UI_COPY.backgroundNotifyLabel}
              />
              <p className="text-xs text-muted leading-relaxed">
                Keeps each app session alive in the background so sites like Instagram can send alerts even when the
                app window is closed. Uses extra memory — disable per app in App Settings if needed.
              </p>
              <p className="text-xs text-muted">
                Security features (fingerprint isolation, tracker blocking, proxy routing, app lock) are managed on
                the{' '}
                <Link to="/security" className="text-accent-hover hover:underline">
                  Security
                </Link>{' '}
                page and per-app Settings.
              </p>
            </SettingCard>
          )}

          {section === 'storage' && (
            <SettingCard title="App storage">
              <p className="text-sm text-muted">
                Each app has an isolated browser profile. Clear data without affecting other apps.
              </p>
              {apps.length === 0 ? (
                <p className="text-sm text-muted">{UI_COPY.settingsNoApps}</p>
              ) : (
                <div className="space-y-3">
                  {apps.map((app) => (
                    <div key={app.id} className="rounded-xl border border-border bg-surface-card p-4">
                      <p className="text-white text-sm font-medium">{app.name}</p>
                      <div className="flex flex-wrap gap-2 mt-3">
                        {(['cache', 'cookies', 'storage', 'all'] as const).map((scope) => (
                          <button
                            key={scope}
                            type="button"
                            disabled={clearing === `${app.id}-${scope}`}
                            onClick={() => void handleClear(app.id, scope)}
                            className="btn-secondary text-[10px] py-1.5 px-2.5 capitalize"
                          >
                            {clearing === `${app.id}-${scope}` ? '…' : `Clear ${scope}`}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </SettingCard>
          )}

          {section === 'about' && (
            <SettingCard title="About WebCell">
              <p className="text-sm text-white">WebCell v{appVersion}</p>
              <p className="text-xs text-muted mt-1">Your app data is stored locally on this device.</p>
              <div className="flex flex-wrap gap-2 mt-4">
                <button
                  type="button"
                  onClick={() => void handleCheckUpdates()}
                  disabled={updateChecking}
                  className="btn-secondary text-sm disabled:opacity-50"
                >
                  {updateChecking ? 'Checking…' : 'Check for updates'}
                </button>
                {isMicrosoftStoreBuild() && (
                  <button
                    type="button"
                    onClick={() => void window.webcell.shell.openExternal(MS_STORE_UPDATE_URL)}
                    className="btn-secondary text-sm"
                  >
                    Open Microsoft Store
                  </button>
                )}
              </div>
              {isMicrosoftStoreBuild() && (
                <p className="text-xs text-muted mt-2">
                  Store installs update through the Microsoft Store after we publish a new package.
                </p>
              )}
              <ul className="text-xs text-muted mt-4 space-y-1 list-disc pl-4">
                <li>Built-in Proxy Store and SMS Store</li>
                <li>Per-app browser isolation and optional PIN lock</li>
                <li>Spaces for organizing your apps</li>
              </ul>
            </SettingCard>
          )}
        </div>
      </div>
    </div>
  )
}
