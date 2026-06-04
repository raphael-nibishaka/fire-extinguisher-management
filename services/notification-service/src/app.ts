import cors from 'cors'
import express, { type Request, type Response, type NextFunction } from 'express'
import { z } from 'zod'
import { ApiError, errorBody, paginationQuerySchema } from '@fems/shared'
import { PrismaClient } from './generated/prisma/index.js'
import { sendBrandedEmail } from './lib/email.js'

const prisma = new PrismaClient()
const SECRET = process.env.SERVICE_SECRET || 'dev_service_secret'

function requireUser(req: Request, _res: Response, next: NextFunction) {
  const userId = req.headers['x-user-id']
  if (typeof userId === 'string') {
    req.auth = { userId }
    return next()
  }
  next(new ApiError('Authentication required', 401))
}

declare global {
  namespace Express {
    interface Request {
      auth?: { userId: string }
    }
  }
}

export function createApp() {
  const app = express()
  app.use(cors())
  app.use(express.json())

  app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'notification-service' }))

  app.post('/internal/notify', async (req, res, next) => {
    try {
      if (req.headers['x-service-secret'] !== SECRET) {
        return res.status(403).json(errorBody('Forbidden'))
      }
      const body = z.object({
        userId: z.string().uuid(),
        title: z.string(),
        message: z.string(),
        notificationType: z.string(),
        email: z.object({ subject: z.string(), html: z.string(), to: z.string().email().optional() }).optional(),
      }).parse(req.body)

      await prisma.notification.create({
        data: {
          userId: body.userId,
          title: body.title,
          message: body.message,
          notificationType: body.notificationType,
        },
      })

      if (body.email?.to) {
        await sendBrandedEmail(body.email.to, body.email.subject, body.email.html)
      }

      res.status(201).json({ ok: true })
    } catch (e) {
      next(e)
    }
  })

  app.get('/', requireUser, async (req, res, next) => {
    try {
      const { page, limit } = paginationQuerySchema.parse(req.query)
      const where = { userId: req.auth!.userId }
      const [data, total, unreadCount] = await Promise.all([
        prisma.notification.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          skip: (page - 1) * limit,
          take: limit,
        }),
        prisma.notification.count({ where }),
        prisma.notification.count({ where: { ...where, isRead: false } }),
      ])
      res.json({
        data,
        meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1, unreadCount },
      })
    } catch (e) {
      next(e)
    }
  })

  app.patch('/:id/read', requireUser, async (req, res, next) => {
    try {
      const { id } = z.object({ id: z.string().uuid() }).parse(req.params)
      await prisma.notification.updateMany({
        where: { id, userId: req.auth!.userId },
        data: { isRead: true },
      })
      res.json({ ok: true })
    } catch (e) {
      next(e)
    }
  })

  app.post('/read-all', requireUser, async (req, res, next) => {
    try {
      await prisma.notification.updateMany({
        where: { userId: req.auth!.userId, isRead: false },
        data: { isRead: true },
      })
      res.json({ ok: true })
    } catch (e) {
      next(e)
    }
  })

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof ApiError) return res.status(err.statusCode).json(errorBody(err.message, err.code))
    console.error(err)
    res.status(500).json(errorBody('Internal server error'))
  })

  return app
}
