import { fetchUserById, notifyUser } from '@fems/shared'
import type { PrismaClient } from '../generated/prisma/index.js'

const DAY_MS = 24 * 60 * 60 * 1000

/** Reminder milestones (days before expiry), ascending for "tightest first" matching. */
const MILESTONES_ASC = [7, 15, 30]

function startOfDay(date: Date): number {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
}

function daysUntil(target: Date): number {
  return Math.round((startOfDay(target) - startOfDay(new Date())) / DAY_MS)
}

function reminderEmail(serialNumber: string, location: string, days: number, expiry: Date) {
  return {
    subject: `Action required: ${serialNumber} expires in ${days} days`,
    html: `
      <h2 style="color:#dc2626;">IgnisSafe Pro — Expiry Reminder</h2>
      <p>Fire extinguisher <strong>${serialNumber}</strong> located at <strong>${location}</strong>
      is due to expire on <strong>${expiry.toLocaleDateString()}</strong> (${days} days remaining).</p>
      <p>Please schedule an inspection from your dashboard to remain compliant.</p>
    `,
  }
}

/**
 * Sends in-app + email reminders to the assigned user when an extinguisher
 * crosses a 30/15/7-day expiry milestone. Idempotent per (extinguisher,
 * milestone, expiry date) via the expiry_reminders table.
 */
export async function runExpiryReminderSweep(prisma: PrismaClient): Promise<number> {
  const now = new Date()
  const horizon = new Date(now.getTime() + (MILESTONES_ASC[MILESTONES_ASC.length - 1] + 1) * DAY_MS)

  const extinguishers = await prisma.fireExtinguisher.findMany({
    where: {
      assignedUserId: { not: null },
      expiryDate: { not: null, gte: now, lte: horizon },
    },
  })

  let sent = 0
  for (const extinguisher of extinguishers) {
    if (!extinguisher.expiryDate || !extinguisher.assignedUserId) continue

    const remaining = daysUntil(extinguisher.expiryDate)
    if (remaining < 0) continue

    const milestone = MILESTONES_ASC.find((threshold) => remaining <= threshold)
    if (milestone == null) continue

    const alreadySent = await prisma.expiryReminder.findUnique({
      where: {
        extinguisherId_daysBefore_expiryDate: {
          extinguisherId: extinguisher.id,
          daysBefore: milestone,
          expiryDate: extinguisher.expiryDate,
        },
      },
    })
    if (alreadySent) continue

    const recipient = await fetchUserById(extinguisher.assignedUserId)
    if (!recipient) continue

    const email = reminderEmail(
      extinguisher.serialNumber,
      extinguisher.location,
      milestone,
      extinguisher.expiryDate,
    )

    await notifyUser({
      userId: extinguisher.assignedUserId,
      title: `Extinguisher expiring in ${milestone} days`,
      message: `${extinguisher.serialNumber} at ${extinguisher.location} expires on ${extinguisher.expiryDate.toLocaleDateString()}. Schedule an inspection.`,
      notificationType: 'expiry_reminder',
      email: { to: recipient.email, subject: email.subject, html: email.html },
    })

    await prisma.expiryReminder.create({
      data: {
        extinguisherId: extinguisher.id,
        daysBefore: milestone,
        expiryDate: extinguisher.expiryDate,
      },
    })
    sent += 1
  }

  return sent
}

export function startExpiryReminderScheduler(prisma: PrismaClient) {
  const run = () =>
    runExpiryReminderSweep(prisma)
      .then((count) => {
        if (count > 0) console.log(`Expiry reminder sweep sent ${count} notification(s)`)
      })
      .catch((err) => console.error('Expiry reminder sweep failed', err))

  // Run shortly after boot, then once per day.
  setTimeout(run, 5000)
  setInterval(run, DAY_MS)
}
