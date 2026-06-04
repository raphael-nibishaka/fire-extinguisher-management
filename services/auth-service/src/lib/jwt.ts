import jwt, { type SignOptions } from 'jsonwebtoken'
import type { UserRole } from '@fems/shared'

const ACCESS_SECRET = process.env.JWT_ACCESS_SECRET || 'dev_access_secret_change_in_prod'
const REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'dev_refresh_secret_change_in_prod'

export type TokenPayload = {
  sub: string
  email: string
  role: UserRole
}

export function signAccessToken(
  payload: TokenPayload,
  expiresIn: SignOptions['expiresIn'] = '15m',
) {
  return jwt.sign(payload, ACCESS_SECRET, { expiresIn })
}

export function signRefreshToken(userId: string) {
  return jwt.sign({ sub: userId }, REFRESH_SECRET, { expiresIn: '7d' })
}

export function verifyAccessToken(token: string) {
  return jwt.verify(token, ACCESS_SECRET) as TokenPayload
}

export function verifyRefreshToken(token: string) {
  return jwt.verify(token, REFRESH_SECRET) as { sub: string }
}
