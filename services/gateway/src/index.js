import cors from 'cors'
import express from 'express'
import rateLimit from 'express-rate-limit'
import { createProxyMiddleware } from 'http-proxy-middleware'
import jwt from 'jsonwebtoken'
import swaggerUi from 'swagger-ui-express'
import { openApiSpec } from './swagger.js'

const PORT = Number(process.env.PORT) || 8080
const JWT_ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'dev_access_secret_change_in_prod'
const SERVICE_SECRET = process.env.SERVICE_SECRET || 'dev_service_secret'

const services = {
  '/api/auth': process.env.AUTH_SERVICE_URL || 'http://localhost:3001',
  '/api/users': process.env.USER_SERVICE_URL || 'http://localhost:3002',
  '/api/extinguishers': process.env.EXT_SERVICE_URL || 'http://localhost:3003',
  '/api/inspections': process.env.INSP_SERVICE_URL || 'http://localhost:3004',
  '/api/maintenance': process.env.MAIN_SERVICE_URL || 'http://localhost:3005',
  '/api/compliance': process.env.COMP_SERVICE_URL || 'http://localhost:3006',
  '/api/reports': process.env.RPT_SERVICE_URL || 'http://localhost:3007',
  '/api/notifications':
    process.env.NOTIF_SERVICE_URL || process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:3008',
  '/api/audit': process.env.AUDIT_SERVICE_URL || 'http://localhost:3009',
}

const publicPaths = [
  /^\/api\/health$/,
  /^\/api\/docs$/,
  /^\/api\/auth\/register$/,
  /^\/api\/auth\/login$/,
  /^\/api\/auth\/verify-email$/,
  /^\/api\/auth\/resend-verification$/,
  /^\/api\/auth\/forgot-password$/,
  /^\/api\/auth\/reset-password$/,
  /^\/api\/auth\/set-password$/,
  /^\/api\/auth\/refresh$/,
]

function isPublic(path) {
  return publicPaths.some((re) => re.test(path))
}

function stripPrefix(path, prefix) {
  const rest = path.slice(prefix.length)
  return rest.length ? rest : '/'
}

const app = express()
app.use(cors({ origin: true, credentials: true }))

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'gateway', timestamp: new Date().toISOString() })
})

app.get('/api/docs.json', (_req, res) => {
  res.json(openApiSpec)
})

app.use(
  '/api/docs',
  swaggerUi.serve,
  swaggerUi.setup(openApiSpec, { customSiteTitle: 'IgnisSafe Pro API Docs' }),
)

const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 100 })

app.use((req, res, next) => {
  if (!req.path.startsWith('/api/')) return next()

  if (isPublic(req.path)) return next()

  const authHeader = req.headers.authorization
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null
  if (!token) {
    return res.status(401).json({ error: { message: 'Authentication required', code: 'UNAUTHORIZED' } })
  }

  try {
    const payload = jwt.verify(token, JWT_ACCESS_SECRET)
    req.headers['x-user-id'] = payload.sub
    req.headers['x-user-role'] = payload.role
    req.headers['x-user-email'] = payload.email

    return next()
  } catch {
    return res.status(401).json({ error: { message: 'Invalid or expired token', code: 'UNAUTHORIZED' } })
  }
})

for (const [prefix, target] of Object.entries(services)) {
  const limiter = prefix === '/api/auth' ? authLimiter : undefined
  app.use(
    prefix,
    ...(limiter ? [limiter] : []),
    createProxyMiddleware({
      target,
      changeOrigin: true,
      pathRewrite: (_path, req) => stripPrefix(req.originalUrl.split('?')[0], prefix),
      on: {
        proxyReq(proxyReq) {
          proxyReq.setHeader('x-service-secret', SERVICE_SECRET)
        },
      },
    }),
  )
}

app.use((_req, res) => {
  res.status(404).json({ error: { message: 'Not found' } })
})

app.listen(PORT, () => {
  console.log(`Gateway listening on http://localhost:${PORT}`)
})
