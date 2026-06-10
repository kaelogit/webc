import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import ToastContainer from './ToastContainer'
import CommandPalette from './CommandPalette'
import OnboardingTour from './OnboardingTour'
import UpdateAvailableModal from './UpdateAvailableModal'

interface AppShellProps {
  children: ReactNode
}

export default function AppShell({ children }: AppShellProps) {
  const location = useLocation()
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [showOnboarding, setShowOnboarding] = useState(false)

  useEffect(() => {
    void window.webcell.preferences.get().then((prefs) => {
      if (!prefs.onboardingCompleted) setShowOnboarding(true)
    })
  }, [])

  const completeOnboarding = useCallback(async () => {
    setShowOnboarding(false)
    await window.webcell.preferences.update({ onboardingCompleted: true })
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey
      if (mod && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen(true)
        return
      }
      if (e.key === '/' && location.pathname === '/' && !isTypingTarget(e.target)) {
        e.preventDefault()
        window.dispatchEvent(new CustomEvent('webcell:focus-search'))
        return
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [location.pathname])

  return (
    <>
      {children}
      <ToastContainer />
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      {showOnboarding && <OnboardingTour onComplete={() => void completeOnboarding()} />}
      <UpdateAvailableModal />
    </>
  )
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable
}
