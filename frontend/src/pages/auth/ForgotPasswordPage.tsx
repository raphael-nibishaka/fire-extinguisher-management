import { useState } from 'react'
import { Link } from 'react-router-dom'
import * as authApi from '@/api/auth'
import { useToast } from '@/providers/ToastProvider'
import { toApiError } from '@/api/errors'

export function ForgotPasswordPage() {
  const { showToast } = useToast()
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      await authApi.forgotPassword(email)
      showToast('success', 'If the account exists, a reset email was sent.')
    } catch (err) {
      showToast('error', toApiError(err).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <h2 className="text-xl font-bold text-slate-900">Forgot password</h2>
      <p className="text-sm text-slate-500">Enter your email to receive reset instructions.</p>
      <input
        required
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
        placeholder="Email"
      />
      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-lg bg-brand-red py-3 text-sm font-semibold text-white"
      >
        Send reset link
      </button>
      <Link to="/login" className="block text-center text-sm text-brand-red hover:underline">
        Back to sign in
      </Link>
    </form>
  )
}
