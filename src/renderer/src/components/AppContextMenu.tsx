import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import type { AppRecord } from '../env'
import { UI_COPY } from '@shared/uiCopy'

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

const SECTIONS: { items: { id: AppMenuAction; label: string; danger?: boolean }[] }[] = [
  {
    items: [
      { id: 'clone', label: 'Add instance' },
      { id: 'details', label: 'View details' }
    ]
  },
  {
    items: [
      { id: 'settings', label: 'Settings' },
      { id: 'assign-space', label: 'Assign to space' },
      { id: 'display', label: 'Display mode' },
      { id: 'lock', label: 'App lock' }
    ]
  },
  {
    items: [
      { id: 'edit', label: 'Edit' },
      { id: 'reinstall', label: UI_COPY.resetApp },
      ...(UI_COPY.showDesktopShortcut
        ? [{ id: 'shortcut' as const, label: UI_COPY.shortcutMenu }]
        : [])
    ]
  },
  {
    items: [{ id: 'uninstall', label: UI_COPY.removeApp, danger: true }]
  }
]

const MENU_WIDTH = 172
const VIEWPORT_PAD = 10
const GAP = 6

interface MenuPlacement {
  top: number
  left: number
  maxHeight: number
}

function computePlacement(rect: DOMRect, menuWidth: number, menuHeight: number): MenuPlacement {
  const vw = window.innerWidth
  const vh = window.innerHeight

  const left = Math.max(VIEWPORT_PAD, Math.min(rect.right - menuWidth, vw - menuWidth - VIEWPORT_PAD))

  const spaceBelow = vh - rect.bottom - GAP - VIEWPORT_PAD
  const spaceAbove = rect.top - GAP - VIEWPORT_PAD

  if (menuHeight <= spaceBelow) {
    return { top: rect.bottom + GAP, left, maxHeight: Math.max(spaceBelow, menuHeight) }
  }

  if (menuHeight <= spaceAbove) {
    return { top: rect.top - menuHeight - GAP, left, maxHeight: Math.max(spaceAbove, menuHeight) }
  }

  if (spaceBelow >= spaceAbove) {
    return { top: rect.bottom + GAP, left, maxHeight: Math.max(140, spaceBelow) }
  }

  const maxHeight = Math.max(140, spaceAbove)
  return { top: Math.max(VIEWPORT_PAD, rect.top - maxHeight - GAP), left, maxHeight }
}

export default function AppContextMenu({ app, onAction }: AppContextMenuProps) {
  const [open, setOpen] = useState(false)
  const [placement, setPlacement] = useState<MenuPlacement | null>(null)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    if (!open || !buttonRef.current) {
      setPlacement(null)
      return
    }

    const place = () => {
      const btn = buttonRef.current
      const menu = menuRef.current
      if (!btn) return

      const rect = btn.getBoundingClientRect()
      const menuHeight = menu?.scrollHeight ?? 320
      const menuWidth = menu?.offsetWidth ?? MENU_WIDTH

      setPlacement(computePlacement(rect, menuWidth, menuHeight))
    }

    place()
    const raf = requestAnimationFrame(place)
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent) => {
      const target = e.target as Node
      if (rootRef.current?.contains(target)) return
      if (menuRef.current?.contains(target)) return
      setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const menu = open ? (
    <>
      <div
        className="app-card-menu-backdrop fixed inset-0 z-[499]"
        aria-hidden="true"
        onMouseDown={() => setOpen(false)}
      />
      <div
        ref={menuRef}
        className="app-card-menu-panel fixed z-[500] w-[172px] overflow-y-auto py-1"
        style={
          placement
            ? { top: placement.top, left: placement.left, maxHeight: placement.maxHeight }
            : { top: -9999, left: -9999, visibility: 'hidden' as const }
        }
        role="menu"
      >
        {SECTIONS.map((section, si) => (
          <div key={si} className={si > 0 ? 'app-card-menu-section' : undefined}>
            {section.items.map((item) => (
              <button
                key={item.id}
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false)
                  onAction(item.id)
                }}
                className={`app-card-menu-item${item.danger ? ' app-card-menu-item-danger' : ''}`}
              >
                {item.label}
              </button>
            ))}
          </div>
        ))}
      </div>
    </>
  ) : null

  return (
    <div className="relative" ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="app-card-menu-btn"
        data-open={open ? 'true' : 'false'}
        aria-label={`Menu for ${app.name}`}
        aria-expanded={open}
        aria-haspopup="menu"
      >
        <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
          <rect x="2" y="4" width="12" height="1.5" rx="0.75" />
          <rect x="2" y="7.25" width="12" height="1.5" rx="0.75" />
          <rect x="2" y="10.5" width="12" height="1.5" rx="0.75" />
        </svg>
      </button>
      {menu && createPortal(menu, document.body)}
    </div>
  )
}
