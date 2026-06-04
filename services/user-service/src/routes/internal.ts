import bcrypt from 'bcrypt'
import { Router } from 'express'
import { UserRole, UserStatus } from '../generated/prisma/index.js'
import { z } from 'zod'
import { parseEmailParam, parseUuidParam } from '../lib/params.js'
import { prisma } from '../lib/prisma.js'
import { serializeUser } from '../lib/serialize.js'
import { requireServiceSecret } from '../middleware/security.js'

export const internalRouter = Router()
internalRouter.use(requireServiceSecret)

const createUserSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.string().email(),
  passwordHash: z.string().optional(),
  role: z.nativeEnum(UserRole),
  status: z.nativeEnum(UserStatus).optional(),
  emailVerified: z.boolean().optional(),
})

internalRouter.post('/users', async (req, res, next) => {
  try {
    const body = createUserSchema.parse(req.body)
    const existing = await prisma.user.findUnique({ where: { email: body.email } })
    if (existing) {
      return res.status(409).json({ error: { message: 'Email already registered', code: 'DUPLICATE' } })
    }
    const user = await prisma.user.create({
      data: {
        firstName: body.firstName,
        lastName: body.lastName,
        email: body.email.toLowerCase(),
        passwordHash: body.passwordHash,
        role: body.role,
        status: body.status ?? (body.role === UserRole.user ? UserStatus.pending_verification : UserStatus.pending_invite),
        emailVerified: body.emailVerified ?? false,
      },
    })
    res.status(201).json({ user: serializeUser(user) })
  } catch (e) {
    next(e)
  }
})

internalRouter.post('/verify-credentials', async (req, res, next) => {
  try {
    const { email, password } = z.object({
      email: z.string().email(),
      password: z.string(),
    }).parse(req.body)

    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } })
    if (!user?.passwordHash) {
      return res.status(401).json({ error: { message: 'Invalid credentials' } })
    }
    const valid = await bcrypt.compare(password, user.passwordHash)
    if (!valid) return res.status(401).json({ error: { message: 'Invalid credentials' } })
    res.json({ user: serializeUser(user) })
  } catch (e) {
    next(e)
  }
})

internalRouter.get('/users', async (req, res, next) => {
  try {
    const role = typeof req.query.role === 'string' ? req.query.role : undefined
    const where = role && (Object.values(UserRole) as string[]).includes(role)
      ? { role: role as UserRole, isActive: true }
      : { isActive: true }
    const users = await prisma.user.findMany({ where, orderBy: { createdAt: 'desc' } })
    res.json({ users: users.map(serializeUser) })
  } catch (e) {
    next(e)
  }
})

internalRouter.get('/users/by-email/:email', async (req, res, next) => {
  try {
    const email = parseEmailParam(req.params)
    const user = await prisma.user.findUnique({
      where: { email },
    })
    if (!user) return res.status(404).json({ error: { message: 'User not found' } })
    res.json({ user: serializeUser(user) })
  } catch (e) {
    next(e)
  }
})

internalRouter.get('/users/:id', async (req, res, next) => {
  try {
    const id = parseUuidParam(req.params)
    const user = await prisma.user.findUnique({ where: { id } })
    if (!user) return res.status(404).json({ error: { message: 'User not found' } })
    res.json({ user: serializeUser(user) })
  } catch (e) {
    next(e)
  }
})

internalRouter.patch('/users/:id/password', async (req, res, next) => {
  try {
    const id = parseUuidParam(req.params)
    const { passwordHash } = z.object({ passwordHash: z.string() }).parse(req.body)
    const user = await prisma.user.update({
      where: { id },
      data: { passwordHash, status: UserStatus.active },
    })
    res.json({ user: serializeUser(user) })
  } catch (e) {
    next(e)
  }
})

internalRouter.patch('/users/:id/verify-email', async (req, res, next) => {
  try {
    const id = parseUuidParam(req.params)
    const user = await prisma.user.update({
      where: { id },
      data: { emailVerified: true, status: UserStatus.active },
    })
    res.json({ user: serializeUser(user) })
  } catch (e) {
    next(e)
  }
})

internalRouter.patch('/users/:id/last-login', async (req, res) => {
  const id = parseUuidParam(req.params)
  await prisma.user.update({
    where: { id },
    data: { lastLogin: new Date() },
  })
  res.json({ ok: true })
})
