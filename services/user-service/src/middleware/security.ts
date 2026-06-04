import type { NextFunction, Request, Response } from 'express'
import { ApiError, errorBody, UserRole } from '@fems/shared'

const SERVICE_SECRET = process.env.SERVICE_SECRET || 'dev_service_secret'

export function requireServiceSecret(req: Request, res: Response, next: NextFunction) {
  if (req.headers['x-service-secret'] === SERVICE_SECRET) return next()
  return res.status(403).json(errorBody('Forbidden', 'FORBIDDEN'))
}

export function requireUser(req: Request, _res: Response, next: NextFunction) {
  const userId = req.headers['x-user-id']
  const role = req.headers['x-user-role']
  if (typeof userId === 'string' && typeof role === 'string') {
    req.auth = { userId, role: role as UserRole }
    return next()
  }
  next(new ApiError('Authentication required', 401, 'UNAUTHORIZED'))
}

export function requireRoles(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.auth) return next(new ApiError('Authentication required', 401))
    if (!roles.includes(req.auth.role)) {
      return next(new ApiError('Insufficient permissions', 403, 'FORBIDDEN'))
    }
    next()
  }
}

declare global {
  namespace Express {
    interface Request {
      auth?: { userId: string; role: UserRole }
    }
  }
}
