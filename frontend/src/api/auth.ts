import { apiClient } from '@/api/client'

export type AuthUser = {
  id: string
  firstName: string
  lastName: string
  email: string
  role: string
  emailVerified: boolean
}

export type LoginResult = {
  accessToken: string
  refreshToken: string
  user: AuthUser
}

export async function login(email: string, password: string) {
  const { data } = await apiClient.post<LoginResult>('/auth/login', { email, password })
  return data
}

export async function register(payload: {
  firstName: string
  lastName: string
  email: string
  password: string
  passwordConfirmation: string
}) {
  const { data } = await apiClient.post<{ message: string }>('/auth/register', payload)
  return data
}

export async function verifyEmail(token: string) {
  const { data } = await apiClient.post<{ message: string }>('/auth/verify-email', { token })
  return data
}

export async function forgotPassword(email: string) {
  const { data } = await apiClient.post<{ message: string }>('/auth/forgot-password', { email })
  return data
}

export async function resetPassword(token: string, password: string, passwordConfirmation: string) {
  const { data } = await apiClient.post<{ message: string }>('/auth/reset-password', {
    token,
    password,
    passwordConfirmation,
  })
  return data
}

export async function setPassword(token: string, password: string, passwordConfirmation: string) {
  const { data } = await apiClient.post<{ message: string }>('/auth/set-password', {
    token,
    password,
    passwordConfirmation,
  })
  return data
}

export async function logout(refreshToken: string, accessToken?: string) {
  await apiClient.post(
    '/auth/logout',
    { refreshToken },
    accessToken ? { headers: { Authorization: `Bearer ${accessToken}` } } : undefined,
  )
}

export async function changePassword(payload: {
  currentPassword: string
  newPassword: string
  passwordConfirmation: string
}) {
  const { data } = await apiClient.post<{ message: string }>('/auth/change-password', payload)
  return data
}

export async function updateProfile(payload: {
  firstName?: string
  lastName?: string
  phoneNumber?: string
}) {
  const { data } = await apiClient.patch<{ user: AuthUser }>('/users/me', payload)
  return data
}

export async function getMe(accessToken: string) {
  const { data } = await apiClient.get<{ user: AuthUser }>('/users/me', {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  return data
}
