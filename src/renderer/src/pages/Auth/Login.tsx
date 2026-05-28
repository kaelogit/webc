import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'
import LogoMark from '../../components/LogoMark'

export default function Login() {
  const navigate = useNavigate()
  const { signIn, loading } = useAuthStore()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    const result = await signIn(email, password)
    if (result.error) setError(result.error)
    else navigate('/')
  }

  return (
    <AuthLayout title="Welcome back" subtitle="Sign in to sync your apps across devices">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <AuthError message={error} />}
        <AuthInput label="Email" type="email" value={email} onChange={setEmail} placeholder="you@example.com" required />
        <AuthInput label="Password" type="password" value={password} onChange={setPassword} placeholder="••••••••" required />
        <div className="text-right">
          <Link to="/forgot-password" className="text-xs text-indigo-400 hover:text-indigo-300">
            Forgot password?
          </Link>
        </div>
        <AuthButton loading={loading}>Sign In</AuthButton>
      </form>
      <p className="text-center text-gray-500 text-sm mt-6">
        No account?{' '}
        <Link to="/register" className="text-indigo-400 hover:text-indigo-300">
          Start free trial
        </Link>
      </p>
    </AuthLayout>
  )
}

export function AuthLayout({
  title,
  subtitle,
  children
}: {
  title: string
  subtitle: string
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(99,102,241,0.12)_0%,_transparent_50%)]" />
      <div className="glass-panel p-8 w-full max-w-md shadow-2xl relative animate-fade-in">
        <div className="flex items-center gap-3 mb-8">
          <LogoMark size="md" />
          <span className="text-white font-bold text-xl tracking-tight">WebCell</span>
        </div>
        <h1 className="text-white text-2xl font-bold tracking-tight">{title}</h1>
        <p className="text-muted text-sm mt-1 mb-6">{subtitle}</p>
        {children}
      </div>
    </div>
  )
}

export function AuthInput({
  label,
  type,
  value,
  onChange,
  placeholder,
  required
}: {
  label: string
  type: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  required?: boolean
}) {
  return (
    <div>
      <label className="block text-xs uppercase tracking-wider text-gray-500 mb-1.5">{label}</label>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        className="w-full input-field py-3"
      />
    </div>
  )
}

export function AuthButton({ children, loading }: { children: React.ReactNode; loading?: boolean }) {
  return (
    <button
      type="submit"
      disabled={loading}
      className="w-full btn-primary py-3"
    >
      {loading ? 'Please wait...' : children}
    </button>
  )
}

export function AuthError({ message }: { message: string }) {
  return (
    <div className="bg-red-500/10 border border-red-500/30 text-red-400 rounded-lg p-3 text-sm">{message}</div>
  )
}
