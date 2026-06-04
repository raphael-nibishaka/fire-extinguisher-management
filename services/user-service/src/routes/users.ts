import { Router } from 'express'
import { inviteAdminSchema, inviteInspectorSchema, paginationQuerySchema, updateProfileSchema, UserRole as SharedRole, ApiError } from '@fems/shared'
import { UserRole, UserStatus } from '../generated/prisma/index.js'
import { prisma } from '../lib/prisma.js'
import { serializeUser } from '../lib/serialize.js'
import { parseUuidParam } from '../lib/params.js'
import { requireRoles, requireUser } from '../middleware/security.js'

export const usersRouter = Router()

usersRouter.get('/me', requireUser, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.auth!.userId } })
    if (!user) throw new ApiError('User not found', 404)
    res.json({ user: serializeUser(user) })
  } catch (e) {
    next(e)
  }
})

usersRouter.patch('/me', requireUser, async (req, res, next) => {
  try {
    const body = updateProfileSchema.parse(req.body)
    const user = await prisma.user.update({
      where: { id: req.auth!.userId },
      data: body,
    })
    res.json({ user: serializeUser(user) })
  } catch (e) {
    next(e)
  }
})

usersRouter.get('/', requireUser, requireRoles(UserRole.super_admin, UserRole.admin), async (req, res, next) => {
  try {
    const { page, limit } = paginationQuerySchema.parse(req.query)
    const [users, total] = await Promise.all([
      prisma.user.findMany({
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count(),
    ])
    res.json({
      data: users.map(serializeUser),
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) || 1 },
    })
  } catch (e) {
    next(e)
  }
})

usersRouter.post('/admins', requireUser, requireRoles(UserRole.super_admin), async (req, res, next) => {
  try {
    const body = inviteAdminSchema.parse(req.body)
    const existing = await prisma.user.findUnique({ where: { email: body.email.toLowerCase() } })
    if (existing) throw new ApiError('Email already registered', 409, 'DUPLICATE')

    const user = await prisma.user.create({
      data: {
        ...body,
        email: body.email.toLowerCase(),
        role: UserRole.admin,
        status: UserStatus.pending_invite,
        emailVerified: false,
      },
    })

    await sendInvite(user)
    res.status(201).json({ user: serializeUser(user), invite: true })
  } catch (e) {
    next(e)
  }
})

usersRouter.post('/inspectors', requireUser, requireRoles(UserRole.super_admin, UserRole.admin), async (req, res, next) => {
  try {
    const body = inviteInspectorSchema.parse(req.body)
    const existing = await prisma.user.findUnique({ where: { email: body.email.toLowerCase() } })
    if (existing) throw new ApiError('Email already registered', 409, 'DUPLICATE')

    const user = await prisma.user.create({
      data: {
        ...body,
        email: body.email.toLowerCase(),
        role: UserRole.inspector,
        status: UserStatus.pending_invite,
        emailVerified: false,
      },
    })

    await sendInvite(user)
    res.status(201).json({ user: serializeUser(user), invite: true })
  } catch (e) {
    next(e)
  }
})

async function sendInvite(user: { id: string; email: string; firstName: string; role: string }) {
  const authUrl = process.env.AUTH_SERVICE_URL || 'http://localhost:3001'
  await fetch(`${authUrl}/internal/invite-token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-service-secret': process.env.SERVICE_SECRET || 'dev_service_secret',
    },
    body: JSON.stringify({
      userId: user.id,
      email: user.email,
      firstName: user.firstName,
      role: user.role,
    }),
  })
}

usersRouter.get('/:id', requireUser, requireRoles(UserRole.super_admin, UserRole.admin), async (req, res, next) => {
  try {
    const id = parseUuidParam(req.params)
    const user = await prisma.user.findUnique({ where: { id } })
    if (!user) throw new ApiError('User not found', 404)
    res.json({ user: serializeUser(user) })
  } catch (e) {
    next(e)
  }
})

usersRouter.patch('/:id', requireUser, requireRoles(UserRole.super_admin, UserRole.admin), async (req, res, next) => {
  try {
    const id = parseUuidParam(req.params)
    const body = updateProfileSchema.parse(req.body)
    const user = await prisma.user.update({
      where: { id },
      data: body,
    })
    res.json({ user: serializeUser(user) })
  } catch (e) {
    next(e)
  }
})

usersRouter.delete('/:id', requireUser, requireRoles(UserRole.super_admin, UserRole.admin), async (req, res, next) => {
  try {
    const id = parseUuidParam(req.params)
    const target = await prisma.user.findUnique({ where: { id } })
    if (!target) throw new ApiError('User not found', 404)
    if (target.role === UserRole.super_admin) {
      throw new ApiError('Cannot delete super admin', 403)
    }
    if (req.auth!.role === UserRole.admin && target.role !== UserRole.inspector && target.role !== UserRole.user) {
      throw new ApiError('Insufficient permissions', 403)
    }
    await prisma.user.update({
      where: { id },
      data: { isActive: false, status: UserStatus.inactive },
    })
    res.json({ message: 'User deactivated' })
  } catch (e) {
    next(e)
  }
})
