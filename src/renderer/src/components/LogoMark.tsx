import logo from '@assets/icons/icons/128x128.png'

interface LogoMarkProps {
  className?: string
  size?: 'sm' | 'md'
}

const sizeClass = {
  sm: 'w-9 h-9',
  md: 'w-10 h-10'
} as const

export default function LogoMark({ className = '', size = 'sm' }: LogoMarkProps) {
  return (
    <img
      src={logo}
      alt="WebCell"
      draggable={false}
      className={`${sizeClass[size]} rounded-xl object-cover shadow-glow-sm shrink-0 ${className}`}
    />
  )
}
