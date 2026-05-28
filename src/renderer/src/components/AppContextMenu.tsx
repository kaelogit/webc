import { useEffect, useRef, useState } from 'react'
import type { AppRecord } from '../env'

export type AppMenuAction =
  | 'clone'
  | 'details'
  | 'settings'
  | 'edit'
  | 'reinstall'
  | 'uninstall'
  | 'shortcut'
  | 'display'
  | 'lock'
  | 'assign-space'

interface AppContextMenuProps {
  app: AppRecord
  onAction: (action: AppMenuAction) => void
}

const ITEMS: { id: AppMenuAction; label: string; danger?: boolean }[] = [
  { id: 'clone', label: 'Clone app' },
  { id: 'details', label: 'View details' },
  { id: 'settings', label: 'Settings' },
  { id: 'assign-space', label: 'Assign to space' },
  { id: 'display', label: 'Change display mode' },
  { id: 'lock', label: 'App lock' },
  { id: 'edit', label: 'Edit' },
  { id: 'reinstall', label: 'Reinstall' },
  { id: 'shortcut', label: 'Add to desktop' },
  { id: 'uninstall', label: 'Uninstall', danger: true }
]

export default function AppContextMenu({ app, onAction }: AppContextMenuProps) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="btn-icon text-base leading-none"
        aria-label={`Menu for ${app.name}`}
      >
        ☰
      </button>
      {open && (
        <div className="absolute right-0 top-full mt-1 z-20 min-w-[180px] py-1 glass-panel shadow-2xl">
          {ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setOpen(false)
                onAction(item.id)
              }}
              className={`w-full text-left px-3 py-2 text-xs transition hover:bg-surface-hover ${
                item.danger ? 'text-red-400' : 'text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
