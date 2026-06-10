import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { fuzzyMatch } from '@shared/fuzzyMatch'
import { UI_COPY } from '@shared/uiCopy'
import { useAppStore } from '../store/appStore'
import AppIcon from './AppIcon'

interface CommandPaletteProps {
  open: boolean
  onClose: () => void
}

interface CommandItem {
  id: string
  label: string
  hint?: string
  icon?: string | null
  appId?: string
  action: () => void
}

const NAV_COMMANDS: Omit<CommandItem, 'action'>[] = [
  { id: 'nav-apps', label: 'Go to Apps', hint: 'Dashboard' },
  { id: 'nav-catalog', label: UI_COPY.addFromCatalog, hint: UI_COPY.commandCatalogHint },
  { id: 'nav-spaces', label: 'Spaces', hint: 'Organize apps' },
  { id: 'nav-security', label: 'Security', hint: 'Isolation overview' },
  { id: 'nav-proxy', label: 'Proxy Store', hint: 'Buy or assign proxies' },
  { id: 'nav-sms', label: 'SMS Store', hint: 'Verification numbers' },
  { id: 'nav-settings', label: 'Settings', hint: 'Preferences' },
  { id: 'nav-profile', label: 'Profile', hint: 'Account' },
  { id: 'nav-upgrade', label: 'Upgrade to Premium', hint: 'Unlimited apps' }
]

const NAV_PATHS: Record<string, string> = {
  'nav-apps': '/',
  'nav-catalog': '/catalog',
  'nav-spaces': '/spaces',
  'nav-security': '/security',
  'nav-proxy': '/proxy-store',
  'nav-sms': '/sms-store',
  'nav-settings': '/settings',
  'nav-profile': '/profile',
  'nav-upgrade': '/upgrade'
}

export default function CommandPalette({ open, onClose }: CommandPaletteProps) {
  const navigate = useNavigate()
  const { apps, requestOpen } = useAppStore()
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  const items = useMemo(() => {
    const list: CommandItem[] = []

    for (const nav of NAV_COMMANDS) {
      list.push({
        ...nav,
        action: () => {
          navigate(NAV_PATHS[nav.id] ?? '/')
          onClose()
        }
      })
    }

    for (const app of apps) {
      list.push({
        id: `open-${app.id}`,
        label: `Open ${app.name}`,
        hint: 'Launch app',
        icon: app.icon_url,
        appId: app.id,
        action: () => {
          void requestOpen(app.id)
          onClose()
        }
      })
    }

    const q = query.trim()
    if (!q) return list.slice(0, 12)

    return list
      .map((item) => ({ item, score: fuzzyMatch(q, `${item.label} ${item.hint ?? ''}`) }))
      .filter((row): row is { item: CommandItem; score: number } => row.score != null)
      .sort((a, b) => a.score - b.score)
      .slice(0, 12)
      .map((row) => row.item)
  }, [apps, navigate, onClose, query, requestOpen])

  useEffect(() => {
    if (!open) return
    setQuery('')
    setIndex(0)
    window.setTimeout(() => inputRef.current?.focus(), 0)
  }, [open])

  useEffect(() => {
    setIndex(0)
  }, [query])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const run = (item: CommandItem) => {
    item.action()
  }

  return (
    <div
      className="fixed inset-0 z-[400] flex items-start justify-center pt-[12vh] bg-black/60 backdrop-blur-sm p-4"
      onMouseDown={onClose}
    >
      <div
        className="glass-panel w-full max-w-xl shadow-2xl overflow-hidden animate-fade-in"
        onMouseDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="Command palette"
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
          <span className="text-muted text-sm">⌘</span>
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault()
                setIndex((i) => Math.min(i + 1, items.length - 1))
              }
              if (e.key === 'ArrowUp') {
                e.preventDefault()
                setIndex((i) => Math.max(i - 1, 0))
              }
              if (e.key === 'Enter' && items[index]) {
                e.preventDefault()
                run(items[index])
              }
            }}
            placeholder="Search apps, pages, actions…"
            className="flex-1 bg-transparent text-white text-sm outline-none placeholder:text-muted"
          />
          <kbd className="text-[10px] text-muted border border-border rounded px-1.5 py-0.5">Esc</kbd>
        </div>
        <ul className="max-h-80 overflow-y-auto py-2">
          {items.length === 0 ? (
            <li className="px-4 py-6 text-center text-sm text-muted">No matches</li>
          ) : (
            items.map((item, i) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => run(item)}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition ${
                    i === index ? 'bg-accent/10 text-white' : 'text-muted hover:bg-surface-hover hover:text-white'
                  }`}
                >
                  {item.appId ? (
                    <div className="w-8 h-8 rounded-lg overflow-hidden ring-1 ring-border shrink-0">
                      <AppIcon appId={item.appId} name={item.label} iconUrl={item.icon} />
                    </div>
                  ) : (
                    <span className="w-8 h-8 rounded-lg bg-surface-hover flex items-center justify-center text-sm shrink-0">
                      →
                    </span>
                  )}
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm truncate">{item.label}</span>
                    {item.hint && <span className="block text-[11px] text-muted truncate">{item.hint}</span>}
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  )
}
