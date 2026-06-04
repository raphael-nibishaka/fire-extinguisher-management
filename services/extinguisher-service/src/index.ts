import cors from 'cors'
import express, { type Request, type Response, type NextFunction } from 'express'
import { z } from 'zod'
import { PrismaClient, ExtinguisherStatus } from './generated/prisma/index.js'
import {
  ApiError,
  auditLog,
  errorBody,
  fetchUserById,
  notifyUser,
  paginationQuerySchema,
  UserRole,
} from '@fems/shared'
import { runExpiryReminderSweep, startExpiryReminderScheduler } from './lib/expiryReminders.js'

const prisma = new PrismaClient()
const PORT = Number(process.env.PORT) || 3003

const idParam = z.object({ id: z.string().uuid() })

const createSchema = z.object({
  serialNumber: z.string().min(1),
  location: z.string().min(1),
  building: z.string().optional(),
  floor: z.string().optional(),
  room: z.string().optional(),
  type: z.string().min(1),
  size: z.string().optional(),
  installationDate: z.string().datetime().optional(),
  expiryDate: z.string().datetime().optional(),
  manufacturer: z.string().optional(),
  status: z.nativeEnum(ExtinguisherStatus).optional(),
  assignedUserId: z.string().uuid().nullable().optional(),
})

const assignSchema = z.object({ assignedUserId: z.string().uuid().nullable() })

function isManager(role: UserRole) {
  return role === UserRole.ADMIN || role === UserRole.SUPER_ADMIN
}

function auth(req: Request) {
  const userId = req.headers['x-user-id']
  const role = req.headers['x-user-role']
  if (typeof userId !== 'string' || typeof role !== 'string') {
    throw new ApiError('Authentication required', 401)
  }
  return { userId, role: role as UserRole }
}

const app = express()
app.use(cors())
app.use(express.json())

app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'extinguisher-service' }))

app.get('/', async (req, res, next) => {
  try {
    const { userId, role } = auth(req)
    const { page, limit } = paginationQuerySchema.parse(req.query)
    const q = typeof req.query.q === 'string' ? req.query.q : ''
    const status = typeof req.query.status === 'string' ? req.query.status : undefined
    const where = {
      // Standard users only see extinguishers assigned to them.
      ...(role === UserRole.USER ? { assignedUserId: userId } : {}),
      ...(status ? { status: status as ExtinguisherStatus } : {}),
      ...(q
        ? {
            OR: [
              { serialNumber: { contains: q, mode: 'insensitive' as const } },
              { location: { contains: q, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    }
    const [data, total] = await Promise.all([
      prisma.fireExtinguisher.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.fireExtinguisher.count({ where }),
    ])
    res.json({ data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } })
  } catch (e) {
    next(e)
  }
})

app.get('/:id', async (req, res, next) => {
  try {
    auth(req)
    const { id } = idParam.parse(req.params)
    const item = await prisma.fireExtinguisher.findUnique({ where: { id } })
    if (!item) throw new ApiError('Not found', 404)
    res.json({ data: item })
  } catch (e) {
    next(e)
  }
})

app.post('/', async (req, res, next) => {
  try {
    const { userId, role } = auth(req)
    if (role === UserRole.USER) throw new ApiError('Forbidden', 403)
    const body = createSchema.parse(req.body)
    const item = await prisma.fireExtinguisher.create({
      data: {
        ...body,
        installationDate: body.installationDate ? new Date(body.installationDate) : undefined,
        expiryDate: body.expiryDate ? new Date(body.expiryDate) : undefined,
      },
    })
    await auditLog({ userId, action: 'create', entityName: 'fire_extinguisher', entityId: item.id })
    res.status(201).json({ data: item })
  } catch (e) {
    next(e)
  }
})

app.patch('/:id', async (req, res, next) => {
  try {
    const { userId, role } = auth(req)
    if (role === UserRole.USER) throw new ApiError('Forbidden', 403)
    const { id } = idParam.parse(req.params)
    const body = createSchema.partial().parse(req.body)
    const item = await prisma.fireExtinguisher.update({
      where: { id },
      data: {
        ...body,
        installationDate: body.installationDate ? new Date(body.installationDate) : undefined,
        expiryDate: body.expiryDate ? new Date(body.expiryDate) : undefined,
      },
    })
    await auditLog({ userId, action: 'update', entityName: 'fire_extinguisher', entityId: item.id })
    res.json({ data: item })
  } catch (e) {
    next(e)
  }
})

app.patch('/:id/assign', async (req, res, next) => {
  try {
    const { userId, role } = auth(req)
    if (!isManager(role)) throw new ApiError('Forbidden', 403)
    const { id } = idParam.parse(req.params)
    const { assignedUserId } = assignSchema.parse(req.body)

    const item = await prisma.fireExtinguisher.update({
      where: { id },
      data: { assignedUserId },
    })
    await auditLog({ userId, action: 'assign', entityName: 'fire_extinguisher', entityId: item.id })

    if (assignedUserId) {
      const recipient = await fetchUserById(assignedUserId)
      await notifyUser({
        userId: assignedUserId,
        title: 'Fire extinguisher assigned to you',
        message: `${item.serialNumber} at ${item.location} is now under your responsibility.`,
        notificationType: 'extinguisher_assigned',
        email: recipient
          ? {
              to: recipient.email,
              subject: 'A fire extinguisher has been assigned to you',
              html: `<p>Hello ${recipient.firstName},</p><p>Extinguisher <strong>${item.serialNumber}</strong> at <strong>${item.location}</strong> has been assigned to you on IgnisSafe Pro.</p>`,
            }
          : undefined,
      })
    }

    res.json({ data: item })
  } catch (e) {
    next(e)
  }
})

app.post('/reminders/run', async (req, res, next) => {
  try {
    const { role } = auth(req)
    if (!isManager(role)) throw new ApiError('Forbidden', 403)
    const sent = await runExpiryReminderSweep(prisma)
    res.json({ data: { sent } })
  } catch (e) {
    next(e)
  }
})

app.delete('/:id', async (req, res, next) => {
  try {
    const { userId, role } = auth(req)
    if (role !== UserRole.ADMIN && role !== UserRole.SUPER_ADMIN) {
      throw new ApiError('Forbidden', 403)
    }
    const { id } = idParam.parse(req.params)
    await prisma.fireExtinguisher.delete({ where: { id } })
    await auditLog({ userId, action: 'delete', entityName: 'fire_extinguisher', entityId: id })
    res.json({ message: 'Deleted' })
  } catch (e) {
    next(e)
  }
})

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof ApiError) return res.status(err.statusCode).json(errorBody(err.message, err.code))
  console.error(err)
  res.status(500).json(errorBody('Internal server error'))
})

app.listen(PORT, () => {
  console.log(`Extinguisher service on http://localhost:${PORT}`)
  startExpiryReminderScheduler(prisma)
})
