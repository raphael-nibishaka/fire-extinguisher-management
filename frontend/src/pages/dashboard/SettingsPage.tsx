import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { KeyRound, UserCog } from 'lucide-react'
import { TextField } from '@/components/ui/Field'
import { Button } from '@/components/ui/Button'
import { useAuth } from '@/providers/AuthProvider'
import { useToast } from '@/providers/ToastProvider'
import { toApiError } from '@/api/errors'
import { changePassword, updateProfile } from '@/api/auth'

export function SettingsPage() {
  const { user, refreshUser, logout } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()

  const [profile, setProfile] = useState({
    firstName: user?.firstName ?? '',
    lastName: user?.lastName ?? '',
  })
  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    passwordConfirmation: '',
  })

  const profileMutation = useMutation({
    mutationFn: () =>
      updateProfile({
        firstName: profile.firstName.trim(),
        lastName: profile.lastName.trim(),
      }),
    onSuccess: async () => {
      await refreshUser()
      showToast('success', 'Profile updated.')
    },
    onError: (e) => showToast('error', toApiError(e).message),
  })

  const passwordMutation = useMutation({
    mutationFn: () => changePassword(passwords),
    onSuccess: async (res) => {
      showToast('success', res.message)
      await logout()
      navigate('/login', { replace: true })
    },
    onError: (e) => showToast('error', toApiError(e).message),
  })

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Account Settings</h1>
        <p className="text-sm text-slate-500">Manage your profile and security credentials.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <header className="mb-5 flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-navy-900/5 text-navy-900">
              <UserCog className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-semibold text-slate-900">Profile</h2>
              <p className="text-xs text-slate-500">Update your personal details.</p>
            </div>
          </header>

          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault()
              profileMutation.mutate()
            }}
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label="First name"
                required
                value={profile.firstName}
                onChange={(e) => setProfile({ ...profile, firstName: e.target.value })}
              />
              <TextField
                label="Last name"
                required
                value={profile.lastName}
                onChange={(e) => setProfile({ ...profile, lastName: e.target.value })}
              />
            </div>
            <TextField label="Email" value={user?.email ?? ''} disabled hint="Email cannot be changed." />
            <div className="flex justify-end">
              <Button type="submit" disabled={profileMutation.isPending}>
                {profileMutation.isPending ? 'Saving…' : 'Save profile'}
              </Button>
            </div>
          </form>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <header className="mb-5 flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-red/10 text-brand-red">
              <KeyRound className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-semibold text-slate-900">Change password</h2>
              <p className="text-xs text-slate-500">You will be signed out after changing it.</p>
            </div>
          </header>

          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault()
              passwordMutation.mutate()
            }}
          >
            <TextField
              label="Current password"
              type="password"
              required
              autoComplete="current-password"
              value={passwords.currentPassword}
              onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
            />
            <TextField
              label="New password"
              type="password"
              required
              autoComplete="new-password"
              hint="At least 8 characters with upper, lower and a number."
              value={passwords.newPassword}
              onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
            />
            <TextField
              label="Confirm new password"
              type="password"
              required
              autoComplete="new-password"
              value={passwords.passwordConfirmation}
              onChange={(e) => setPasswords({ ...passwords, passwordConfirmation: e.target.value })}
            />
            <div className="flex justify-end">
              <Button type="submit" disabled={passwordMutation.isPending}>
                {passwordMutation.isPending ? 'Updating…' : 'Update password'}
              </Button>
            </div>
          </form>
        </section>
      </div>
    </div>
  )
}
