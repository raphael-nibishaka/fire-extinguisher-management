import cors from 'cors'
import express from 'express'
import { internalRouter } from './routes/internal.js'
import { usersRouter } from './routes/users.js'
import { errorHandler } from './middleware/errors.js'

export function createApp() {
  const app = express()
  app.use(cors())
  app.use(express.json())

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'user-service' })
  })

  app.use('/internal', internalRouter)
  app.use('/', usersRouter)

  app.use(errorHandler)
  return app
}
