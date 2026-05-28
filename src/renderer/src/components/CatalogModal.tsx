import { useState } from 'react'
import { APP_CATALOG, CATALOG_CATEGORIES, searchCatalog, type CatalogApp, type CatalogCategory } from '@shared/catalog'
import { useAppStore } from '../store/appStore'
import DisplayModeModal from './DisplayModeModal'

interface CatalogModalProps {
  onClose: () => void
}

export default function CatalogModal({ onClose }: CatalogModalProps) {
  const { installFromCatalog, apps, isPremium, appLimit } = useAppStore()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<CatalogCategory | 'All'>('All')
  const [pendingApp, setPendingApp] = useState<CatalogApp | null>(null)
  const [error, setError] = useState('')

  const atLimit = !isPremium && apps.length >= appLimit
  const results = searchCatalog(search, category)
  const installedCount = (catalogId: string) => apps.filter((a) => a.catalog_id === catalogId).length

  const beginInstall = (catalogApp: CatalogApp) => {
    if (atLimit) {
      setError('App limit reached. Upgrade to Premium for unlimited apps.')
      return
    }
    setError('')
    setPendingApp(catalogApp)
  }

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4">
        <div className="glass-panel w-full max-w-4xl max-h-[88vh] shadow-2xl flex flex-col animate-fade-in">
          <div className="flex items-center justify-between px-6 py-5 border-b border-border shrink-0">
            <div>
              <h2 className="text-white font-bold text-lg">Install App</h2>
              <p className="text-muted text-sm mt-0.5">Pick an app, then choose its screen type</p>
            </div>
            <button onClick={onClose} className="btn-icon text-base">
              ✕
            </button>
          </div>

          <div className="px-6 py-4 border-b border-border space-y-3 shrink-0">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search apps…"
              className="input-field"
              autoFocus
            />
            <div className="flex flex-wrap gap-2">
              <Chip label="All" active={category === 'All'} onClick={() => setCategory('All')} />
              {CATALOG_CATEGORIES.map((cat) => (
                <Chip key={cat} label={cat} active={category === cat} onClick={() => setCategory(cat)} />
              ))}
            </div>
          </div>

          {error && <div className="mx-6 mt-4 alert-error shrink-0">{error}</div>}

          <div className="flex-1 overflow-auto p-6">
            {results.length === 0 ? (
              <p className="text-center text-muted text-sm py-16">No apps match your search.</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                {results.map((catalogApp) => {
                  const count = installedCount(catalogApp.id)
                  return (
                    <div key={catalogApp.id} className="catalog-card">
                      <div className="flex items-center gap-3 mb-3">
                        <img
                          src={catalogApp.icon}
                          alt=""
                          className="w-11 h-11 rounded-xl bg-surface-hover ring-1 ring-border"
                          onError={(e) => {
                            ;(e.target as HTMLImageElement).src = `https://www.google.com/s2/favicons?domain=${catalogApp.url}&sz=128`
                          }}
                        />
                        <div className="min-w-0 flex-1">
                          <h3 className="text-white text-sm font-semibold truncate">{catalogApp.name}</h3>
                          <p className="text-[11px] text-muted truncate">{catalogApp.category}</p>
                        </div>
                      </div>
                      <p className="text-xs text-muted mb-3 line-clamp-2 leading-relaxed">{catalogApp.description}</p>
                      <button
                        onClick={() => beginInstall(catalogApp)}
                        disabled={atLimit}
                        className="w-full btn-primary py-2 text-xs disabled:opacity-40"
                      >
                        {count > 0 ? `Install Again (${count})` : 'Install'}
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          <div className="px-6 py-3 border-t border-border text-xs text-muted shrink-0">
            {APP_CATALOG.length} apps · Each install is fully isolated
          </div>
        </div>
      </div>

      {pendingApp && (
        <DisplayModeModal
          appName={pendingApp.name}
          icon={pendingApp.icon}
          purpose="install"
          onClose={() => setPendingApp(null)}
          onConfirm={async (windowConfig) => {
            await installFromCatalog(pendingApp.id, undefined, windowConfig)
            setPendingApp(null)
            onClose()
          }}
        />
      )}
    </>
  )
}

function Chip({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} className={`chip ${active ? 'chip-active' : 'chip-inactive'}`}>
      {label}
    </button>
  )
}
