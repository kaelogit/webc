import { useState } from 'react'
import type { CatalogApp } from '@shared/catalog'
import { WINDOW_PRESETS, type WindowPreset, type WindowConfig } from '@shared/windowPresets'
import { UI_COPY } from '@shared/uiCopy'
import Modal from './Modal'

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
    <Modal
      title={appName}
      onClose={onClose}
      size="xl"
      closeOnBackdrop={!busy}
      footer={
        <div className="flex justify-end gap-3">
          <button type="button" onClick={onClose} className="btn-secondary" disabled={busy}>
            Cancel
          </button>
          <button type="button" onClick={() => void handleConfirm()} disabled={busy} className="btn-primary">
            {busy ? 'Please wait…' : purpose === 'launch' ? 'Open app' : purpose === 'change' ? 'Save' : UI_COPY.displayModeConfirm}
          </button>
        </div>
      }
    >
      <div className="flex items-start gap-4 mb-4">
        {icon && (
          <img
            src={icon}
            alt=""
            className="w-12 h-12 rounded-xl object-cover bg-surface-hover ring-1 ring-border shrink-0"
          />
        )}
        <div className="min-w-0">
          <p className="text-xs font-medium text-accent uppercase tracking-wider">{titles[purpose]}</p>
          {purpose === 'launch' && (
            <p className="text-muted text-sm mt-1">Choose Fold, Classic, or Wide for this app</p>
          )}
        </div>
      </div>

      {busy && purpose === 'install' ? (
        <div className="py-12 text-center">
          <p className="text-white font-semibold">{UI_COPY.addingTitle(appName)}</p>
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
    </Modal>
  )
}

function DevicePreview({ aspect, active, preset }: { aspect: number; active: boolean; preset: WindowPreset }) {
  const isPortrait = aspect < 1
  const isFold = preset === 'vertical'
  const boxW = isFold ? 40 : isPortrait ? 28 : 48
  const boxH = isFold ? 50 : isPortrait ? 48 : 30
  const sideTabs = preset === 'wide'
  const bottomTabs = preset === 'vertical'
  return (
    <div className="flex items-center justify-center h-14">
      <div
        className={`rounded border-2 flex flex-col overflow-hidden ${active ? 'border-accent bg-accent/10' : 'border-border bg-surface-hover'}`}
        style={{ width: boxW, height: boxH }}
      >
        <div className={`w-full shrink-0 ${sideTabs ? 'h-full flex flex-row' : 'flex flex-col flex-1 min-h-0'}`}>
          {sideTabs && (
            <div
              className={`h-full shrink-0 w-[14px] ${active ? 'bg-accent/40' : 'bg-white/10'}`}
            />
          )}
          {!sideTabs && !bottomTabs && (
            <div className={`w-full h-[6px] shrink-0 ${active ? 'bg-accent/40' : 'bg-white/10'}`} />
          )}
          {!sideTabs && (
            <div className={`flex-1 min-h-0 ${bottomTabs ? '' : ''}`} />
          )}
        </div>
        {bottomTabs && (
          <div className={`w-full h-[7px] shrink-0 flex gap-0.5 px-0.5 items-center ${active ? 'bg-accent/30' : 'bg-white/10'}`}>
            <span className={`h-1 flex-1 rounded-full ${active ? 'bg-accent/60' : 'bg-white/20'}`} />
            <span className={`h-1 w-2 rounded-full ${active ? 'bg-accent/40' : 'bg-white/15'}`} />
          </div>
        )}
      </div>
    </div>
  )
}

/** @deprecated use DisplayModeModal */
export type InstallSetupCatalogApp = CatalogApp
