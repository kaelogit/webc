import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuthStore } from '../../store/authStore'
import { AuthLayout, AuthInput, AuthButton, AuthError } from './Login'

export default function ForgotPassword() {
  const { resetPassword, loading } = useAuthStore()
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    const result = await resetPassword(email)
    if (result.error) setError(result.error)
    else setSent(true)
  }

  return (
    <AuthLayout title="Reset password" subtitle="We'll send a reset link to your email">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <AuthError message={error} />}
        {sent ? (
          <div className="bg-green-500/10 border border-green-500/30 text-green-400 rounded-lg p-3 text-sm">
            Reset link sent. Check your inbox.
          </div>
        ) : (
          <>
            <AuthInput label="Email" type="email" value={email} onChange={setEmail} placeholder="you@example.com" required />
            <AuthButton loading={loading}>Send Reset Link</AuthButton>
          </>
        )}
      </form>
      <p className="text-center text-gray-500 text-sm mt-6">
        <Link to="/login" className="text-indigo-400 hover:text-indigo-300">
          ← Back to sign in
        </Link>
      </p>
    </AuthLayout>
  )
}
