import { useEffect, useId, useRef, type ReactNode } from 'react'

interface ModalProps {
  open?: boolean
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl'
  closeOnBackdrop?: boolean
  zIndex?: number
  hideHeader?: boolean
  contentClassName?: string
  panelClassName?: string
}

const WIDTH = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-2xl'
} as const

export default function Modal({
  open = true,
  title,
  onClose,
  children,
  footer,
  size = 'md',
  closeOnBackdrop = true,
  zIndex = 200,
  hideHeader = false,
  contentClassName = '',
  panelClassName = ''
}: ModalProps) {
  const titleId = useId()
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    panelRef.current?.focus()
    return () => document.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 flex items-center justify-center bg-black/70 backdrop-blur-md p-4"
      style={{ zIndex }}
      onMouseDown={() => closeOnBackdrop && onClose()}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className={`glass-panel w-full ${WIDTH[size]} shadow-2xl animate-fade-in outline-none max-h-[90vh] flex flex-col ${panelClassName}`}
        onMouseDown={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={hideHeader ? undefined : titleId}
      >
        {!hideHeader && (
          <div className="px-6 pt-5 pb-2 flex items-start justify-between gap-3 shrink-0">
            <h2 id={titleId} className="text-white font-semibold text-lg">
              {title}
            </h2>
            <button type="button" onClick={onClose} className="btn-icon shrink-0" aria-label="Close">
              ✕
            </button>
          </div>
        )}
        <div className={`px-6 pb-4 overflow-y-auto flex-1 min-h-0 ${contentClassName}`}>{children}</div>
        {footer && <div className="px-6 py-4 border-t border-border shrink-0">{footer}</div>}
      </div>
    </div>
  )
}
