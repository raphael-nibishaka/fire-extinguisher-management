const USER_URL = process.env.USER_SERVICE_URL || 'http://localhost:3002'

function serviceSecret() {
  return process.env.SERVICE_SECRET || 'dev_service_secret'
}

async function userFetch(path: string, init?: RequestInit) {
  const res = await fetch(`${USER_URL}/internal${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      'x-service-secret': serviceSecret(),
      ...(init?.headers ?? {}),
    },
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const err = new Error(data?.error?.message ?? 'User service error') as Error & { status: number }
    err.status = res.status
    throw err
  }
  return data
}

export const userClient = {
  createUser(body: Record<string, unknown>) {
    return userFetch('/users', { method: 'POST', body: JSON.stringify(body) })
  },
  verifyCredentials(email: string, password: string) {
    return userFetch('/verify-credentials', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    })
  },
  getUser(id: string) {
    return userFetch(`/users/${id}`)
  },
  setPassword(id: string, passwordHash: string) {
    return userFetch(`/users/${id}/password`, {
      method: 'PATCH',
      body: JSON.stringify({ passwordHash }),
    })
  },
  verifyEmail(id: string) {
    return userFetch(`/users/${id}/verify-email`, { method: 'PATCH' })
  },
  lastLogin(id: string) {
    return userFetch(`/users/${id}/last-login`, { method: 'PATCH' })
  },
}
