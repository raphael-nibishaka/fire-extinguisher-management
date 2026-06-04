import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import * as authApi from '@/api/auth'
import { Spinner } from '@/components/ui/Spinner'

export function VerifyEmailPage() {
  const [params] = useSearchParams()
  const [status, setStatus] = useState<'loading' | 'ok' | 'error'>('loading')

  useEffect(() => {
    const token = params.get('token')
    if (!token) {
      setStatus('error')
      return
    }
    authApi
      .verifyEmail(token)
      .then(() => setStatus('ok'))
      .catch(() => setStatus('error'))
  }, [params])

  if (status === 'loading') {
    return (
      <div className="flex flex-col items-center py-8">
        <Spinner />
        <p className="mt-4 text-sm text-slate-600">Verifying your email…</p>
      </div>
    )
  }

  return (
    <div className="text-center">
      <h2 className="text-xl font-bold text-slate-900">
        {status === 'ok' ? 'Email verified' : 'Verification failed'}
      </h2>
      <p className="mt-2 text-sm text-slate-600">
        {status === 'ok'
          ? 'You can now sign in to IgnisSafe Pro.'
          : 'The link may be invalid or expired.'}
      </p>
      <Link to="/login" className="mt-6 inline-block text-sm font-semibold text-brand-red hover:underline">
        Sign in
      </Link>
    </div>
  )
}
