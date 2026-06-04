import type { NextFunction, Request, Response } from 'express'
import { ApiError, errorBody } from '@fems/shared'
import { ZodError } from 'zod'

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof ApiError) {
    return res.status(err.statusCode).json(errorBody(err.message, err.code))
  }
  if (err instanceof ZodError) {
    return res.status(400).json(errorBody(err.errors[0]?.message ?? 'Validation failed', 'VALIDATION'))
  }
  const e = err as Error & { status?: number }
  if (e.status) {
    return res.status(e.status).json(errorBody(e.message))
  }
  console.error(err)
  return res.status(500).json(errorBody('Internal server error'))
}
