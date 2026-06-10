import { useState } from 'react'
import { APP_CATALOG, CATALOG_CATEGORIES, searchCatalog, type CatalogApp, type CatalogCategory } from '@shared/catalog'
import { useAppStore } from '../store/appStore'
import { UI_COPY } from '@shared/uiCopy'
import DisplayModeModal from './DisplayModeModal'
import Modal from './Modal'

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
      <Modal
        title={UI_COPY.catalogTitle}
        onClose={onClose}
        size="xl"
        zIndex={50}
        contentClassName="p-0 flex flex-col min-h-0"
        panelClassName="max-h-[88vh]"
        footer={
          <p className="text-xs text-muted">
            {UI_COPY.catalogReady(APP_CATALOG.length)} · {UI_COPY.catalogIsolation}
          </p>
        }
      >
        <p className="text-muted text-sm px-6 pt-0 pb-3 shrink-0">Pick an app, then choose its screen type</p>

        <div className="px-6 pb-4 border-b border-border space-y-3 shrink-0">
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

        <div className="flex-1 overflow-auto p-6 min-h-[280px]">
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
                        className="w-11 h-11 rounded-xl object-cover bg-surface-hover ring-1 ring-border"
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
                      {count > 0 ? UI_COPY.addAgain(count) : UI_COPY.addVerb}
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </Modal>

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
