import { useState } from 'react'
import { Link } from 'react-router-dom'
import * as authApi from '@/api/auth'
import { useToast } from '@/providers/ToastProvider'
import { toApiError } from '@/api/errors'

export function RegisterPage() {
  const { showToast } = useToast()
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    passwordConfirmation: '',
  })
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      await authApi.register(form)
      setDone(true)
      showToast('success', 'Check your email to verify your account.')
    } catch (err) {
      showToast('error', toApiError(err).message, 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  if (done) {
    return (
      <div className="text-center">
        <h2 className="text-xl font-bold text-slate-900">Verify your email</h2>
        <p className="mt-2 text-sm text-slate-600">
          We sent a verification link to <strong>{form.email}</strong>.
        </p>
        <Link to="/login" className="mt-6 inline-block text-sm font-semibold text-brand-red hover:underline">
          Back to sign in
        </Link>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <h2 className="text-xl font-bold text-slate-900">Create account</h2>
      <div className="grid grid-cols-2 gap-3">
        <input
          required
          placeholder="First name"
          value={form.firstName}
          onChange={(e) => setForm({ ...form, firstName: e.target.value })}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
        />
        <input
          required
          placeholder="Last name"
          value={form.lastName}
          onChange={(e) => setForm({ ...form, lastName: e.target.value })}
          className="rounded-lg border border-slate-200 px-3 py-2 text-sm"
        />
      </div>
      <input
        required
        type="email"
        placeholder="Email"
        value={form.email}
        onChange={(e) => setForm({ ...form, email: e.target.value })}
        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
      />
      <input
        required
        type="password"
        placeholder="Password"
        value={form.password}
        onChange={(e) => setForm({ ...form, password: e.target.value })}
        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
      />
      <input
        required
        type="password"
        placeholder="Confirm password"
        value={form.passwordConfirmation}
        onChange={(e) => setForm({ ...form, passwordConfirmation: e.target.value })}
        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
      />
      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-lg bg-brand-red py-3 text-sm font-semibold text-white hover:bg-brand-red-hover disabled:opacity-60"
      >
        {loading ? 'Creating…' : 'Register'}
      </button>
      <p className="text-center text-sm text-slate-600">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-brand-red hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  )
}
