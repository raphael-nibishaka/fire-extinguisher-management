import { randomBytes } from 'node:crypto'
import { TokenType } from '../generated/prisma/index.js'
import { prisma } from './prisma.js'

export function generateToken() {
  return randomBytes(32).toString('hex')
}

export async function createUserToken(userId: string, type: TokenType, hoursValid: number) {
  const token = generateToken()
  const expiryTime = new Date(Date.now() + hoursValid * 60 * 60 * 1000)
  await prisma.userToken.create({
    data: { userId, token, type, expiryTime },
  })
  return token
}

export async function consumeToken(token: string, type: TokenType) {
  const record = await prisma.userToken.findFirst({
    where: { token, type, used: false, expiryTime: { gt: new Date() } },
  })
  if (!record) return null
  await prisma.userToken.update({ where: { id: record.id }, data: { used: true } })
  return record
}
