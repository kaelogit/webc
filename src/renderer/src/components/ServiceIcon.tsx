import { useState } from 'react'
import { serviceIconUrl, serviceInitial } from '@shared/smsServiceIcons'

export default function ServiceIcon({
  serviceId,
  name,
  size = 22,
  className = ''
}: {
  serviceId: string
  name?: string
  size?: number
  className?: string
}) {
  const [failed, setFailed] = useState(false)
  const url = serviceIconUrl(serviceId)
  const initial = serviceInitial(serviceId, name)

  if (!url || failed) {
    return (
      <span
        className={`inline-flex items-center justify-center rounded-lg bg-surface-hover text-muted font-semibold shrink-0 ${className}`}
        style={{ width: size, height: size, fontSize: Math.round(size * 0.45) }}
      >
        {initial}
      </span>
    )
  }

  return (
    <img
      src={url}
      alt=""
      width={size}
      height={size}
      className={`rounded-lg shrink-0 object-contain bg-surface-hover p-0.5 ${className}`}
      onError={() => setFailed(true)}
    />
  )
}
