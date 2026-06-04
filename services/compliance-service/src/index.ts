import cors from 'cors'
import express, { type Request, type Response, type NextFunction } from 'express'
import { z } from 'zod'
import { PrismaClient } from './generated/prisma/index.js'
import { ApiError, auditLog, errorBody, paginationQuerySchema } from '@fems/shared'

const prisma = new PrismaClient()
const PORT = Number(process.env.PORT) || 3006
const EXT_URL = process.env.EXT_SERVICE_URL || 'http://localhost:3003'
const SECRET = process.env.SERVICE_SECRET || 'dev_service_secret'

function auth(req: Request) {
  if (typeof req.headers['x-user-id'] !== 'string') throw new ApiError('Authentication required', 401)
  return req.headers['x-user-id'] as string
}

const app = express()
app.use(cors())
app.use(express.json())

app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'compliance-service' }))

app.get('/dashboard', async (req, res, next) => {
  try {
    auth(req)
    const extRes = await fetch(`${EXT_URL}/`, {
      headers: {
        'x-user-id': req.headers['x-user-id'] as string,
        'x-user-role': req.headers['x-user-role'] as string,
      },
    })
    const extData = extRes.ok ? await extRes.json() : { data: [] }
    const extinguishers = extData.data ?? []
    const expired = extinguishers.filter((e: { status: string }) => e.status === 'expired').length
    const due = extinguishers.filter((e: { status: string }) => e.status === 'due_for_inspection').length
    const total = extinguishers.length || 1
    const compliant = extinguishers.filter((e: { status: string }) => e.status === 'active').length
    const score = Math.round((compliant / total) * 100)
    res.json({
      data: {
        complianceScore: score,
        expired,
        dueForInspection: due,
        totalAssets: extinguishers.length,
      },
    })
  } catch (e) {
    next(e)
  }
})

app.get('/', async (req, res, next) => {
  try {
    auth(req)
    const { page, limit } = paginationQuerySchema.parse(req.query)
    const [data, total] = await Promise.all([
      prisma.complianceRecord.findMany({ skip: (page - 1) * limit, take: limit, orderBy: { createdAt: 'desc' } }),
      prisma.complianceRecord.count(),
    ])
    res.json({ data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } })
  } catch (e) {
    next(e)
  }
})

app.post('/', async (req, res, next) => {
  try {
    const userId = auth(req)
    const body = z.object({
      extinguisherId: z.string().uuid(),
      complianceStatus: z.string(),
      remarks: z.string().optional(),
      complianceCheckDate: z.string(),
    }).parse(req.body)
    const record = await prisma.complianceRecord.create({
      data: { ...body, complianceCheckDate: new Date(body.complianceCheckDate) },
    })
    await auditLog({ userId, action: 'create', entityName: 'compliance_record', entityId: record.id })
    res.status(201).json({ data: record })
  } catch (e) {
    next(e)
  }
})

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof ApiError) return res.status(err.statusCode).json(errorBody(err.message, err.code))
  console.error(err)
  res.status(500).json(errorBody('Internal server error'))
})

app.listen(PORT, () => console.log(`Compliance service on http://localhost:${PORT}`))
