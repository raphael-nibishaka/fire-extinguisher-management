import cors from 'cors'
import express, { type Request, type Response, type NextFunction } from 'express'
import { z } from 'zod'
import { PrismaClient } from './generated/prisma/index.js'
import { ApiError, auditLog, errorBody, paginationQuerySchema, UserRole } from '@fems/shared'

const prisma = new PrismaClient()
const PORT = Number(process.env.PORT) || 3005

function auth(req: Request) {
  const userId = req.headers['x-user-id']
  const role = req.headers['x-user-role']
  if (typeof userId !== 'string' || typeof role !== 'string') throw new ApiError('Authentication required', 401)
  return { userId, role: role as UserRole }
}

const app = express()
app.use(cors())
app.use(express.json())

app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'maintenance-service' }))

app.get('/stats', async (req, res, next) => {
  try {
    auth(req)
    const total = await prisma.maintenanceLog.count()
    const spend = await prisma.maintenanceLog.aggregate({ _sum: { cost: true } })
    res.json({ data: { total, totalSpend: spend._sum.cost ?? 0 } })
  } catch (e) {
    next(e)
  }
})

app.get('/', async (req, res, next) => {
  try {
    auth(req)
    const { page, limit } = paginationQuerySchema.parse(req.query)
    const [data, total] = await Promise.all([
      prisma.maintenanceLog.findMany({ skip: (page - 1) * limit, take: limit, orderBy: { maintenanceDate: 'desc' } }),
      prisma.maintenanceLog.count(),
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
      actionTaken: z.string(),
      issuesIdentified: z.string().optional(),
      recommendations: z.string().optional(),
      maintenanceDate: z.string(),
      cost: z.number().optional(),
    }).parse(req.body)
    const log = await prisma.maintenanceLog.create({
      data: { ...body, inspectorId: userId, maintenanceDate: new Date(body.maintenanceDate) },
    })
    await auditLog({ userId, action: 'create', entityName: 'maintenance_log', entityId: log.id })
    res.status(201).json({ data: log })
  } catch (e) {
    next(e)
  }
})

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof ApiError) return res.status(err.statusCode).json(errorBody(err.message, err.code))
  console.error(err)
  res.status(500).json(errorBody('Internal server error'))
})

app.listen(PORT, () => console.log(`Maintenance service on http://localhost:${PORT}`))
