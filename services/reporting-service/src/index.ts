import cors from 'cors'
import express, { type Request, type Response, type NextFunction } from 'express'
import { z } from 'zod'
import { PrismaClient } from './generated/prisma/index.js'
import { ApiError, auditLog, errorBody, paginationQuerySchema, UserRole } from '@fems/shared'
import { REPORT_TYPES, buildReport, type ReportType } from './lib/reports.js'
import { renderReport } from './lib/render.js'

const prisma = new PrismaClient()
const PORT = Number(process.env.PORT) || 3007

function auth(req: Request) {
  const userId = req.headers['x-user-id']
  const role = req.headers['x-user-role']
  if (typeof userId !== 'string' || typeof role !== 'string') {
    throw new ApiError('Authentication required', 401)
  }
  return { userId, role: role as UserRole }
}

function requireReportManager(role: UserRole) {
  if (role !== UserRole.ADMIN && role !== UserRole.SUPER_ADMIN) {
    throw new ApiError('Forbidden', 403)
  }
}

const app = express()
app.use(cors())
app.use(express.json())

app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'reporting-service' }))

app.get('/', async (req, res, next) => {
  try {
    auth(req)
    const { page, limit } = paginationQuerySchema.parse(req.query)
    const [data, total] = await Promise.all([
      prisma.report.findMany({ skip: (page - 1) * limit, take: limit, orderBy: { generatedAt: 'desc' } }),
      prisma.report.count(),
    ])
    res.json({ data, meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 } })
  } catch (e) {
    next(e)
  }
})

app.get('/summary', async (req, res, next) => {
  try {
    const { userId, role } = auth(req)
    const reports = await Promise.all(
      REPORT_TYPES.map((type) => buildReport(type, { userId, role })),
    )
    const data = reports.map((report) => ({
      type: report.type,
      title: report.title,
      summary: report.summary,
      recordCount: report.rows.length,
    }))
    res.json({ data })
  } catch (e) {
    next(e)
  }
})

const generateSchema = z.object({
  reportType: z.enum(REPORT_TYPES),
  reportFormat: z.enum(['csv', 'pdf']),
  reportName: z.string().min(1).max(120).optional(),
})

app.post('/generate', async (req, res, next) => {
  try {
    const { userId, role } = auth(req)
    requireReportManager(role)
    const body = generateSchema.parse(req.body)
    const reportType: ReportType = body.reportType
    const reportName = body.reportName?.trim() || `${reportType}-${new Date().toISOString().slice(0, 10)}`

    const report = await buildReport(reportType, { userId, role })
    const rendered = await renderReport(report, body.reportFormat)

    const record = await prisma.report.create({
      data: {
        generatedBy: userId,
        reportType,
        reportFormat: body.reportFormat,
        reportName,
      },
    })
    await auditLog({ userId, action: 'generate', entityName: 'report', entityId: record.id })

    res.status(201).json({
      data: record,
      download: {
        content: rendered.content,
        encoding: rendered.encoding,
        contentType: rendered.contentType,
        filename: `${reportName}.${rendered.extension}`,
      },
    })
  } catch (e) {
    next(e)
  }
})

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof ApiError) return res.status(err.statusCode).json(errorBody(err.message, err.code))
  if (err instanceof z.ZodError) {
    return res.status(400).json(errorBody('Validation failed', 'VALIDATION_ERROR'))
  }
  console.error(err)
  res.status(500).json(errorBody('Internal server error'))
})

app.listen(PORT, () => console.log(`Reporting service on http://localhost:${PORT}`))
