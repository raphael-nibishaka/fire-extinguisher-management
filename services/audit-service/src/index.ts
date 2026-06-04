import cors from 'cors'
import express, { type Request, type Response, type NextFunction } from 'express'
import { z } from 'zod'
import { ApiError, errorBody, paginationQuerySchema, UserRole } from '@fems/shared'
import { PrismaClient } from './generated/prisma/index.js'

const prisma = new PrismaClient()
const PORT = Number(process.env.PORT) || 3009
const SECRET = process.env.SERVICE_SECRET || 'dev_service_secret'

const app = express()
app.use(cors())
app.use(express.json())

app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'audit-service' }))

app.post('/internal/log', async (req, res) => {
  if (req.headers['x-service-secret'] !== SECRET) {
    return res.status(403).json(errorBody('Forbidden'))
  }
  const body = z.object({
    userId: z.string().uuid().optional(),
    action: z.string(),
    entityName: z.string(),
    entityId: z.string().uuid().optional(),
    description: z.string().optional(),
    ipAddress: z.string().optional(),
  }).parse(req.body)

  const log = await prisma.auditLog.create({ data: body })
  res.status(201).json({ log })
})

app.get('/', async (req, res, next) => {
  try {
    const role = req.headers['x-user-role']
    if (role !== UserRole.SUPER_ADMIN && role !== UserRole.ADMIN) {
      throw new ApiError('Forbidden', 403)
    }
    const { page, limit } = paginationQuerySchema.parse(req.query)
    const [data, total] = await Promise.all([
      prisma.auditLog.findMany({
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.auditLog.count(),
    ])
    res.json({
      data,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
    })
  } catch (e) {
    next(e)
  }
})

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof ApiError) return res.status(err.statusCode).json(errorBody(err.message, err.code))
  console.error(err)
  res.status(500).json(errorBody('Internal server error'))
})

app.listen(PORT, () => console.log(`Audit service on http://localhost:${PORT}`))
