import { useState } from 'react'
import { APP_CATALOG, CATALOG_CATEGORIES, searchCatalog, type CatalogApp, type CatalogCategory } from '@shared/catalog'
import { useAppStore } from '../../store/appStore'
import { UI_COPY } from '@shared/uiCopy'
import DisplayModeModal from '../../components/DisplayModeModal'

export default function CatalogPage() {
  const { installFromCatalog, apps, isPremium, appLimit } = useAppStore()
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState<CatalogCategory | 'All'>('All')
  const [pendingApp, setPendingApp] = useState<CatalogApp | null>(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState<string | null>(null)

  const atLimit = !isPremium && apps.length >= appLimit
  const results = searchCatalog(search, category)
  const installedCount = (catalogId: string) => apps.filter((a) => a.catalog_id === catalogId).length

  const beginInstall = (catalogApp: CatalogApp) => {
    if (atLimit) {
      setError('App limit reached. Upgrade to Premium for unlimited apps.')
      return
    }
    setError('')
    setSuccess(null)
    setPendingApp(catalogApp)
  }

  return (
    <>
      <div className="flex-1 bg-surface overflow-auto">
        <div className="page-header">
          <h1 className="page-title">App Catalog</h1>
          <p className="page-subtitle">{UI_COPY.catalogReady(APP_CATALOG.length)}</p>
        </div>

        <div className="p-8 space-y-5">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search apps…"
            className="input-field max-w-md"
          />

          <div className="flex flex-wrap gap-2">
            <Chip label="All" active={category === 'All'} onClick={() => setCategory('All')} />
            {CATALOG_CATEGORIES.map((cat) => (
              <Chip key={cat} label={cat} active={category === cat} onClick={() => setCategory(cat)} />
            ))}
          </div>

          {error && <div className="alert-error">{error}</div>}
          {success && (
            <div className="bg-green-500/10 border border-green-500/25 text-green-400 rounded-xl p-3 text-sm">
              {success}
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
            {results.map((catalogApp) => {
              const count = installedCount(catalogApp.id)
              return (
                <div key={catalogApp.id} className="catalog-card">
                  <div className="flex items-center gap-3 mb-3">
                    <img
                      src={catalogApp.icon}
                      alt=""
                      className="w-11 h-11 rounded-xl object-cover bg-surface-hover ring-1 ring-border"
                      onError={(e) => {
                        ;(e.target as HTMLImageElement).src = `https://www.google.com/s2/favicons?domain=${catalogApp.url}&sz=128`
                      }}
                    />
                    <div className="min-w-0">
                      <h3 className="text-white text-sm font-semibold truncate">{catalogApp.name}</h3>
                      <p className="text-[11px] text-muted">{catalogApp.category}</p>
                    </div>
                  </div>
                  <p className="text-xs text-muted mb-3 line-clamp-2 leading-relaxed">{catalogApp.description}</p>
                  <button
                    onClick={() => beginInstall(catalogApp)}
                    disabled={atLimit}
                    className="w-full btn-primary py-2 text-xs disabled:opacity-40"
                  >
                    {count > 0 ? UI_COPY.addAgain(count) : UI_COPY.addVerb}
                  </button>
                </div>
              )
            })}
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
            setSuccess(UI_COPY.addedSuccess(pendingApp.name))
            setPendingApp(null)
            setTimeout(() => setSuccess(null), 3000)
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
