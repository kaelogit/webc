import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'
import { AuthLayout, AuthInput, AuthButton, AuthError } from './Login'

export default function Register() {
  const { signUp, loading } = useAuthStore()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    const result = await signUp(email, password, name)
    if (result.error) setError(result.error)
    else setSuccess(true)
  }

  return (
    <AuthLayout title="Create your account" subtitle="7-day Premium trial included · unlimited apps during trial">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <AuthError message={error} />}
        {success && (
          <div className="bg-green-500/10 border border-green-500/30 text-green-400 rounded-lg p-3 text-sm">
            Account created! Sign in to start your 7-day Premium trial.
          </div>
        )}
        <AuthInput label="Full name" type="text" value={name} onChange={setName} placeholder="Your name" required />
        <AuthInput label="Email" type="email" value={email} onChange={setEmail} placeholder="you@example.com" required />
        <AuthInput
          label="Password"
          type="password"
          value={password}
          onChange={setPassword}
          placeholder="Min. 6 characters"
          required
        />
        <AuthButton loading={loading}>Create Account</AuthButton>
      </form>
      <p className="text-center text-gray-500 text-sm mt-6">
        Already have an account?{' '}
        <Link to="/login" className="text-indigo-400 hover:text-indigo-300">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  )
}
