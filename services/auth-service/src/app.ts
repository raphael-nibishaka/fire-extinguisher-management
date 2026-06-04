import cors from 'cors'
import express from 'express'
import { authRouter } from './routes/auth.js'
import { errorHandler } from './middleware/errors.js'

export function createApp() {
  const app = express()
  app.use(cors())
  app.use(express.json())
  app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'auth-service' }))
  app.use('/', authRouter)
  app.use(errorHandler)
  return app
}
