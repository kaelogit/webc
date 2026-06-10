import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { UI_COPY } from '@shared/uiCopy'
import Modal from './Modal'

interface OnboardingTourProps {
  onComplete: () => void
}

const STEPS = [
  {
    title: UI_COPY.onboardingTitle,
    body: UI_COPY.onboardingBody,
    cta: 'Next',
    action: null as 'catalog' | 'security' | null
  },
  {
    title: 'Open and pick up where you left off',
    body: 'Click Open on any app card. WebCell restores your last tabs automatically so you can jump back in instantly.',
    cta: 'Next',
    action: null
  },
  {
    title: 'Optional: lock & proxy per app',
    body: 'Use the ⋮ menu → Settings to add a PIN lock or route an app through its own proxy. Great for extra accounts.',
    cta: 'Get started',
    action: 'security' as const
  }
]

export default function OnboardingTour({ onComplete }: OnboardingTourProps) {
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const current = STEPS[step]

  const finish = () => {
    onComplete()
  }

  const next = () => {
    if (step >= STEPS.length - 1) {
      if (current.action === 'security') navigate('/security')
      finish()
      return
    }
    setStep((s) => s + 1)
  }

  return (
    <Modal
      title={`Welcome to WebCell · Step ${step + 1} of ${STEPS.length}`}
      onClose={finish}
      size="md"
      closeOnBackdrop={false}
      zIndex={350}
      footer={
        <div className="flex items-center justify-between gap-3">
          <button type="button" onClick={finish} className="btn-secondary py-2 text-sm">
            Skip tour
          </button>
          <div className="flex gap-1.5">
            {STEPS.map((_, i) => (
              <span
                key={i}
                className={`w-2 h-2 rounded-full ${i === step ? 'bg-accent' : 'bg-surface-hover'}`}
              />
            ))}
          </div>
          <button type="button" onClick={next} className="btn-primary py-2 text-sm">
            {current.cta}
          </button>
        </div>
      }
    >
      <h3 className="text-white font-semibold text-base mb-2">{current.title}</h3>
      <p className="text-sm text-muted leading-relaxed">{current.body}</p>
      {step === 0 && (
        <button
          type="button"
          onClick={() => {
            navigate('/catalog')
            finish()
          }}
          className="mt-4 text-sm text-accent-hover hover:underline"
        >
          Open catalog now →
        </button>
      )}
    </Modal>
  )
}
