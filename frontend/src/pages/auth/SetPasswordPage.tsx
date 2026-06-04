import { useState } from 'react'
import { useSearchParams, useNavigate } from 'react-router-dom'
import * as authApi from '@/api/auth'
import { useToast } from '@/providers/ToastProvider'
import { toApiError } from '@/api/errors'

export function SetPasswordPage() {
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
      await authApi.setPassword(token, password, passwordConfirmation)
      showToast('success', 'Password set. You can sign in.')
      navigate('/login')
    } catch (err) {
      showToast('error', toApiError(err).message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <h2 className="text-xl font-bold text-slate-900">Set your password</h2>
      <p className="text-sm text-slate-500">Complete your IgnisSafe Pro account setup.</p>
      <input
        required
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
        placeholder="Password"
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
        Activate account
      </button>
    </form>
  )
}
