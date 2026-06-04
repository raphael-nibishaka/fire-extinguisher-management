export async function auditLog(payload: {
  userId?: string
  action: string
  entityName: string
  entityId?: string
  description?: string
}) {
  const url = process.env.AUDIT_SERVICE_URL || 'http://localhost:3009'
  const secret = process.env.SERVICE_SECRET || 'dev_service_secret'
  try {
    await fetch(`${url}/internal/log`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-service-secret': secret },
      body: JSON.stringify(payload),
    })
  } catch (e) {
    console.error('Audit log failed', e)
  }
}

export async function notifyUser(payload: {
  userId: string
  title: string
  message: string
  notificationType: string
  email?: { to: string; subject: string; html: string }
}) {
  const url = process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:3008'
  const secret = process.env.SERVICE_SECRET || 'dev_service_secret'
  try {
    await fetch(`${url}/internal/notify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-service-secret': secret },
      body: JSON.stringify(payload),
    })
  } catch (e) {
    console.error('Notify failed', e)
  }
}

export type DirectoryUser = {
  id: string
  firstName: string
  lastName: string
  email: string
  role: string
}

function userServiceUrl() {
  return process.env.USER_SERVICE_URL || 'http://localhost:3002'
}

function serviceSecret() {
  return process.env.SERVICE_SECRET || 'dev_service_secret'
}

export async function fetchUserById(id: string): Promise<DirectoryUser | null> {
  try {
    const res = await fetch(`${userServiceUrl()}/internal/users/${id}`, {
      headers: { 'x-service-secret': serviceSecret() },
    })
    if (!res.ok) return null
    const data = (await res.json()) as { user?: DirectoryUser }
    return data.user ?? null
  } catch (e) {
    console.error('fetchUserById failed', e)
    return null
  }
}

export async function fetchUsersByRole(role: string): Promise<DirectoryUser[]> {
  try {
    const res = await fetch(
      `${userServiceUrl()}/internal/users?role=${encodeURIComponent(role)}`,
      { headers: { 'x-service-secret': serviceSecret() } },
    )
    if (!res.ok) return []
    const data = (await res.json()) as { users?: DirectoryUser[] }
    return data.users ?? []
  } catch (e) {
    console.error('fetchUsersByRole failed', e)
    return []
  }
}
