import { z } from 'zod'

export function parseUuidParam(params: { id?: string | string[] }) {
  return z.object({ id: z.string().uuid() }).parse(params).id
}

export function parseEmailParam(params: { email?: string | string[] }) {
  const { email } = z.object({ email: z.string().email() }).parse(params)
  return email.toLowerCase()
}
