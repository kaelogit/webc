import { useState } from 'react'

interface AppIconProps {
  appId: string
  name: string
  iconUrl?: string | null
  className?: string
}

export default function AppIcon({
  appId,
  name,
  iconUrl,
  className = 'w-full h-full object-cover rounded-xl'
}: AppIconProps) {
  const [failed, setFailed] = useState(false)
  const src = iconUrl && !failed ? iconUrl : null

  if (!src) {
    return (
      <span className="text-lg font-bold text-accent">{name.charAt(0).toUpperCase()}</span>
    )
  }

  return (
    <img
      key={`${appId}-${src}`}
      src={src}
      alt=""
      className={className}
      onError={() => setFailed(true)}
    />
  )
}
