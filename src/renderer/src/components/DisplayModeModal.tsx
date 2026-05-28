import { useState } from 'react'
import type { CatalogApp } from '@shared/catalog'
import type { AppRecord } from '../env'
import { WINDOW_PRESETS, type WindowPreset, type WindowConfig } from '@shared/windowPresets'

interface DisplayModeModalProps {
  appName: string
  icon?: string | null
  url?: string
  currentPreset?: WindowPreset
  purpose: 'install' | 'launch' | 'change'
  onClose: () => void
  onConfirm: (config: WindowConfig) => Promise<void>
}

export default function DisplayModeModal({
  appName,
  icon,
  url,
  currentPreset = 'classic',
  purpose,
  onClose,
  onConfirm
}: DisplayModeModalProps) {
  const [selected, setSelected] = useState<WindowPreset>(currentPreset)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const preset = WINDOW_PRESETS.find((p) => p.id === selected) ?? WINDOW_PRESETS[1]

  const titles = {
    install: 'Choose display mode',
    launch: 'How should this app open?',
    change: 'Change display mode'
  }

  const handleConfirm = async () => {
    setBusy(true)
    setError('')
    try {
      if (purpose === 'install') await new Promise((r) => setTimeout(r, 600))
      await onConfirm({ preset: selected, width: preset.width, height: preset.height })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed')
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 backdrop-blur-md p-4">
      <div className="glass-panel w-full max-w-2xl shadow-2xl animate-fade-in">
        <div className="flex items-start gap-4 px-6 pt-6 pb-4 border-b border-border">
          {icon && (
            <img src={icon} alt="" className="w-12 h-12 rounded-xl bg-surface-hover ring-1 ring-border shrink-0" />
          )}
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-accent uppercase tracking-wider">{titles[purpose]}</p>
            <h2 className="text-white text-xl font-bold mt-0.5">{appName}</h2>
            {purpose === 'launch' && (
              <p className="text-muted text-sm mt-1">Choose Vertical, Classic, or Wide for this app</p>
            )}
          </div>
          <button onClick={onClose} className="btn-icon shrink-0" disabled={busy}>
            ✕
          </button>
        </div>

        <div className="p-6">
          {busy && purpose === 'install' ? (
            <div className="py-12 text-center">
              <p className="text-white font-semibold">Installing {appName}…</p>
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-3">
              {WINDOW_PRESETS.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => setSelected(option.id)}
                  disabled={busy}
                  className={`preset-card ${selected === option.id ? 'preset-card-active' : ''}`}
                >
                  <DevicePreview aspect={option.aspect} active={selected === option.id} preset={option.id} />
                  <p className="text-white text-sm font-semibold mt-3">{option.label}</p>
                  <p className="text-muted text-[11px] mt-1 leading-relaxed">{option.description}</p>
                  <p className="text-muted-2 text-[10px] mt-1.5 font-mono">
                    {option.width} × {option.height}
                  </p>
                </button>
              ))}
            </div>
          )}
          {error && <div className="mt-4 alert-error">{error}</div>}
        </div>

        <div className="flex justify-end gap-3 px-6 py-4 border-t border-border">
          <button type="button" onClick={onClose} className="btn-secondary" disabled={busy}>
            Cancel
          </button>
          <button type="button" onClick={handleConfirm} disabled={busy} className="btn-primary">
            {busy ? 'Please wait…' : purpose === 'launch' ? 'Open app' : purpose === 'change' ? 'Save' : 'Install'}
          </button>
        </div>
      </div>
    </div>
  )
}

function DevicePreview({ aspect, active, preset }: { aspect: number; active: boolean; preset: WindowPreset }) {
  const isPortrait = aspect < 1
  const boxW = isPortrait ? 28 : 48
  const boxH = isPortrait ? 48 : 30
  const sideTabs = preset === 'vertical' || preset === 'wide'
  return (
    <div className="flex items-center justify-center h-14">
      <div
        className={`rounded border-2 flex overflow-hidden ${active ? 'border-accent bg-accent/10' : 'border-border bg-surface-hover'}`}
        style={{ width: boxW, height: boxH }}
      >
        {sideTabs && (
          <div className={`h-full shrink-0 ${preset === 'wide' ? 'w-[14px]' : 'w-[10px]'} ${active ? 'bg-accent/40' : 'bg-white/10'}`} />
        )}
        {!sideTabs && (
          <div className={`w-full h-[6px] shrink-0 self-start ${active ? 'bg-accent/40' : 'bg-white/10'}`} />
        )}
      </div>
    </div>
  )
}

/** @deprecated use DisplayModeModal */
export type InstallSetupCatalogApp = CatalogApp
