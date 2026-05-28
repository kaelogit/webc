import { useState } from 'react'
import { countryFlagEmoji, countryFlagUrl } from '@shared/countryFlags'

export default function CountryFlag({
  code,
  size = 20,
  className = ''
}: {
  code: string
  size?: number
  className?: string
}) {
  const [failed, setFailed] = useState(false)
  const url = countryFlagUrl(code)

  if (!url || failed) {
    return (
      <span className={`inline-flex items-center justify-center shrink-0 ${className}`} style={{ width: size, height: size }}>
        <span style={{ fontSize: Math.round(size * 0.85) }}>{countryFlagEmoji(code)}</span>
      </span>
    )
  }

  return (
    <img
      src={url}
      alt=""
      width={size}
      height={size}
      className={`rounded-full shrink-0 object-cover ${className}`}
      onError={() => setFailed(true)}
    />
  )
}
