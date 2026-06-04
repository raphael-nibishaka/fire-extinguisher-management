import { useState } from 'react'
import { Link, useSearchParams, useNavigate } from 'react-router-dom'
import * as authApi from '@/api/auth'
import { useToast } from '@/providers/ToastProvider'
import { toApiError } from '@/api/errors'

export function ResetPasswordPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [password, setPassword] = useState('')
  const [passwordConfirmation, setPasswordConfirmation] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const token = params.get('token')
    if (!token) return
    setLoading(true)
    try {
      await authApi.resetPassword(token, password, passwordConfirmation)
      showToast('success', 'Password updated. You can sign in.')
      navigate('/login')
    } catch (err) {
      showToast('error', toApiError(err).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <h2 className="text-xl font-bold text-slate-900">Reset password</h2>
      <input
        required
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
        placeholder="New password"
      />
      <input
        required
        type="password"
        value={passwordConfirmation}
        onChange={(e) => setPasswordConfirmation(e.target.value)}
        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
        placeholder="Confirm password"
      />
      <button type="submit" disabled={loading} className="w-full rounded-lg bg-brand-red py-3 text-sm font-semibold text-white">
        Update password
      </button>
      <Link to="/login" className="block text-center text-sm text-brand-red">
        Sign in
      </Link>
    </form>
  )
}
