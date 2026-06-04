const NOTIF_URL = process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:3008'
const SECRET = process.env.SERVICE_SECRET || 'dev_service_secret'
const APP_URL = process.env.APP_PUBLIC_URL || 'http://localhost:5173'

export async function sendNotification(payload: {
  userId: string
  title: string
  message: string
  notificationType: string
  email?: { subject: string; html: string; to: string }
}) {
  try {
    await fetch(`${NOTIF_URL}/internal/notify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-service-secret': SECRET,
      },
      body: JSON.stringify(payload),
    })
  } catch (e) {
    console.error('Notification failed', e)
  }
}

export function verificationEmailLink(token: string) {
  return `${APP_URL}/verify-email?token=${encodeURIComponent(token)}`
}

export function inviteEmailLink(token: string) {
  return `${APP_URL}/set-password?token=${encodeURIComponent(token)}`
}

export function resetPasswordLink(token: string) {
  return `${APP_URL}/reset-password?token=${encodeURIComponent(token)}`
}
