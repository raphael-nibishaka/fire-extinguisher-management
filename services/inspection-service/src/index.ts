import cors from 'cors'
import express, { type Request, type Response, type NextFunction } from 'express'
import { z } from 'zod'
import { PrismaClient, InspectionStatus } from './generated/prisma/index.js'
import {
  ApiError,
  auditLog,
  errorBody,
  fetchUserById,
  fetchUsersByRole,
  notifyUser,
  paginationQuerySchema,
  UserRole,
} from '@fems/shared'

const prisma = new PrismaClient()
const PORT = Number(process.env.PORT) || 3004

function auth(req: Request) {
  const userId = req.headers['x-user-id']
  const role = req.headers['x-user-role']
  if (typeof userId !== 'string' || typeof role !== 'string') throw new ApiError('Authentication required', 401)
  return { userId, role: role as UserRole }
}

function isAdmin(role: UserRole) {
  return role === UserRole.ADMIN || role === UserRole.SUPER_ADMIN
}

async function notifyAdmins(title: string, message: string, notificationType: string) {
  const admins = [
    ...(await fetchUsersByRole(UserRole.ADMIN)),
    ...(await fetchUsersByRole(UserRole.SUPER_ADMIN)),
  ]
  await Promise.all(
    admins.map((admin) =>
      notifyUser({
        userId: admin.id,
        title,
        message,
        notificationType,
        email: { to: admin.email, subject: title, html: `<p>${message}</p>` },
      }),
    ),
  )
}

const app = express()
app.use(cors())
app.use(express.json())

app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'inspection-service' }))

app.get('/stats', async (req, res, next) => {
  try {
    auth(req)
    const [completed, pending, overdue] = await Promise.all([
      prisma.inspection.count({ where: { inspectionStatus: InspectionStatus.completed } }),
      prisma.inspectionSchedule.count({ where: { scheduleStatus: InspectionStatus.scheduled } }),
      prisma.inspectionSchedule.count({ where: { scheduleStatus: InspectionStatus.overdue } }),
    ])
    res.json({ data: { completed, pending, overdue } })
  } catch (e) {
    next(e)
  }
})

app.get('/schedules', async (req, res, next) => {
  try {
    auth(req)
    const { page, limit } = paginationQuerySchema.parse(req.query)
    const [data, total] = await Promise.all([
      prisma.inspectionSchedule.findMany({ skip: (page - 1) * limit, take: limit, orderBy: { scheduledDate: 'asc' } }),
      prisma.inspectionSchedule.count(),
    ])
    res.json({ data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } })
  } catch (e) {
    next(e)
  }
})

app.post('/schedules', async (req, res, next) => {
  try {
    const { userId, role } = auth(req)
    const body = z.object({
      extinguisherId: z.string().uuid(),
      assignedInspector: z.string().uuid().optional(),
      scheduledDate: z.string(),
      scheduledTime: z.string().optional(),
      notes: z.string().optional(),
    }).parse(req.body)

    // A standard user can only request an inspection; admins assign the inspector later.
    const assignedInspector = role === UserRole.USER ? undefined : body.assignedInspector
    const scheduleStatus = assignedInspector ? InspectionStatus.scheduled : InspectionStatus.pending

    const schedule = await prisma.inspectionSchedule.create({
      data: {
        extinguisherId: body.extinguisherId,
        requestedBy: userId,
        assignedInspector: assignedInspector ?? null,
        scheduledDate: new Date(body.scheduledDate),
        scheduledTime: body.scheduledTime,
        notes: body.notes,
        scheduleStatus,
      },
    })

    if (assignedInspector) {
      await notifyUser({
        userId: assignedInspector,
        title: 'Inspection assigned to you',
        message: `An inspection is scheduled for ${new Date(body.scheduledDate).toLocaleDateString()}.`,
        notificationType: 'inspection_scheduled',
      })
    } else {
      await notifyAdmins(
        'New inspection request',
        `A user requested an inspection for ${new Date(body.scheduledDate).toLocaleDateString()}. Assign an inspector to proceed.`,
        'inspection_requested',
      )
    }

    await auditLog({ userId, action: 'create', entityName: 'inspection_schedule', entityId: schedule.id })
    res.status(201).json({ data: schedule })
  } catch (e) {
    next(e)
  }
})

app.patch('/schedules/:id', async (req, res, next) => {
  try {
    const { userId, role } = auth(req)
    if (!isAdmin(role)) throw new ApiError('Forbidden', 403)
    const { id } = z.object({ id: z.string().uuid() }).parse(req.params)
    const body = z.object({
      assignedInspector: z.string().uuid(),
      scheduledDate: z.string().optional(),
      scheduledTime: z.string().optional(),
    }).parse(req.body)

    const schedule = await prisma.inspectionSchedule.update({
      where: { id },
      data: {
        assignedInspector: body.assignedInspector,
        scheduleStatus: InspectionStatus.scheduled,
        ...(body.scheduledDate ? { scheduledDate: new Date(body.scheduledDate) } : {}),
        ...(body.scheduledTime ? { scheduledTime: body.scheduledTime } : {}),
      },
    })

    await notifyUser({
      userId: body.assignedInspector,
      title: 'Inspection assigned to you',
      message: `You have been assigned an inspection scheduled for ${schedule.scheduledDate.toLocaleDateString()}.`,
      notificationType: 'inspection_assigned',
    })
    await auditLog({ userId, action: 'assign', entityName: 'inspection_schedule', entityId: schedule.id })

    res.json({ data: schedule })
  } catch (e) {
    next(e)
  }
})

app.get('/', async (req, res, next) => {
  try {
    auth(req)
    const { page, limit } = paginationQuerySchema.parse(req.query)
    const [data, total] = await Promise.all([
      prisma.inspection.findMany({ skip: (page - 1) * limit, take: limit, orderBy: { inspectionDate: 'desc' } }),
      prisma.inspection.count(),
    ])
    res.json({ data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } })
  } catch (e) {
    next(e)
  }
})

app.post('/', async (req, res, next) => {
  try {
    const { userId, role } = auth(req)
    if (role !== UserRole.INSPECTOR && role !== UserRole.ADMIN && role !== UserRole.SUPER_ADMIN) {
      throw new ApiError('Forbidden', 403)
    }
    const body = z.object({
      extinguisherId: z.string().uuid(),
      scheduleId: z.string().uuid().optional(),
      inspectionDate: z.string(),
      inspectionStatus: z.nativeEnum(InspectionStatus),
      observations: z.string().optional(),
      findings: z.string().optional(),
      recommendations: z.string().optional(),
    }).parse(req.body)
    const inspection = await prisma.inspection.create({
      data: {
        extinguisherId: body.extinguisherId,
        inspectorId: userId,
        inspectionDate: new Date(body.inspectionDate),
        inspectionStatus: body.inspectionStatus,
        observations: body.observations,
        findings: body.findings,
        recommendations: body.recommendations,
      },
    })

    // Close out the related schedule (explicit link, or the latest open one for the asset).
    const schedule = body.scheduleId
      ? await prisma.inspectionSchedule.findUnique({ where: { id: body.scheduleId } })
      : await prisma.inspectionSchedule.findFirst({
          where: {
            extinguisherId: body.extinguisherId,
            scheduleStatus: { in: [InspectionStatus.pending, InspectionStatus.scheduled] },
          },
          orderBy: { scheduledDate: 'asc' },
        })

    if (schedule) {
      await prisma.inspectionSchedule.update({
        where: { id: schedule.id },
        data: { scheduleStatus: InspectionStatus.completed },
      })
      if (schedule.requestedBy) {
        const recipient = await fetchUserById(schedule.requestedBy)
        await notifyUser({
          userId: schedule.requestedBy,
          title: 'Inspection completed',
          message: `The inspection you requested has been completed (${body.inspectionStatus}).`,
          notificationType: 'inspection_completed',
          email: recipient
            ? {
                to: recipient.email,
                subject: 'Your inspection has been completed',
                html: `<p>Hello ${recipient.firstName},</p><p>The inspection you requested has been completed with status <strong>${body.inspectionStatus}</strong>.</p>`,
              }
            : undefined,
        })
      }
    }

    await auditLog({ userId, action: 'create', entityName: 'inspection', entityId: inspection.id })
    res.status(201).json({ data: inspection })
  } catch (e) {
    next(e)
  }
})

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof ApiError) return res.status(err.statusCode).json(errorBody(err.message, err.code))
  console.error(err)
  res.status(500).json(errorBody('Internal server error'))
})

app.listen(PORT, () => console.log(`Inspection service on http://localhost:${PORT}`))
