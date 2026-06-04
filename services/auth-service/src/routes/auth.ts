import bcrypt from 'bcrypt'
import { Router } from 'express'
import { z } from 'zod'
import { TokenType } from '../generated/prisma/index.js'
import {
  registerSchema,
  loginSchema,
  verifyEmailSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  setPasswordSchema,
  changePasswordSchema,
  UserRole,
  ApiError,
} from '@fems/shared'
import { prisma } from '../lib/prisma.js'
import { userClient } from '../lib/userClient.js'
import {
  inviteEmailLink,
  resetPasswordLink,
  sendNotification,
  verificationEmailLink,
} from '../lib/notifyClient.js'
import { createUserToken, consumeToken } from '../lib/tokens.js'
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../lib/jwt.js'

export const authRouter = Router()

authRouter.post('/register', async (req, res, next) => {
  try {
    const body = registerSchema.parse(req.body)
    const passwordHash = await bcrypt.hash(body.password, 12)
    const { user } = await userClient.createUser({
      firstName: body.firstName,
      lastName: body.lastName,
      email: body.email,
      passwordHash,
      role: UserRole.USER,
      emailVerified: false,
    })

    const token = await createUserToken(user.id, TokenType.email_verify, 24)
    const link = verificationEmailLink(token)
    await sendNotification({
      userId: user.id,
      title: 'Verify your email',
      message: 'Please verify your IgnisSafe Pro account.',
      notificationType: 'email_verify',
      email: {
        to: user.email,
        subject: 'Verify your IgnisSafe Pro account',
        html: `<p>Hello ${user.firstName},</p><p><a href="${link}">Verify your email</a></p><p>This link expires in 24 hours.</p>`,
      },
    })

    res.status(201).json({
      message: 'Registration successful. Please check your email to verify your account.',
    })
  } catch (e) {
    next(e)
  }
})

authRouter.post('/verify-email', async (req, res, next) => {
  try {
    const { token } = verifyEmailSchema.parse(req.body)
    const record = await consumeToken(token, TokenType.email_verify)
    if (!record) throw new ApiError('Invalid or expired token', 400)
    await userClient.verifyEmail(record.userId)
    res.json({ message: 'Email verified successfully' })
  } catch (e) {
    next(e)
  }
})

authRouter.post('/resend-verification', async (req, res, next) => {
  try {
    const { email } = loginSchema.pick({ email: true }).parse(req.body)
    const lookup = await fetch(
      `${process.env.USER_SERVICE_URL || 'http://localhost:3002'}/internal/users/by-email/${encodeURIComponent(email)}`,
      { headers: { 'x-service-secret': process.env.SERVICE_SECRET || 'dev_service_secret' } },
    )
    if (!lookup.ok) {
      return res.json({ message: 'If the account exists, a verification email was sent.' })
    }
    const data = await lookup.json()
    if (data.user.emailVerified) {
      return res.json({ message: 'If the account exists, a verification email was sent.' })
    }
    const verifyToken = await createUserToken(data.user.id, TokenType.email_verify, 24)
    const link = verificationEmailLink(verifyToken)
    await sendNotification({
      userId: data.user.id,
      title: 'Verify your email',
      message: 'Verification email resent.',
      notificationType: 'email_verify',
      email: {
        to: data.user.email,
        subject: 'Verify your IgnisSafe Pro account',
        html: `<p><a href="${link}">Verify your email</a></p>`,
      },
    })
    res.json({ message: 'If the account exists, a verification email was sent.' })
  } catch (e) {
    next(e)
  }
})

authRouter.post('/login', async (req, res, next) => {
  try {
    const body = loginSchema.parse(req.body)
    const { user } = await userClient.verifyCredentials(body.email, body.password)

    if (!user.isActive) throw new ApiError('Account is inactive', 403)
    if (user.role === UserRole.USER && !user.emailVerified) {
      throw new ApiError('Please verify your email before signing in', 403, 'EMAIL_NOT_VERIFIED')
    }
    if (user.status === 'pending_invite') {
      throw new ApiError('Please set your password using the invite link', 403, 'INVITE_PENDING')
    }

    const payload = { sub: user.id, email: user.email, role: user.role }
    const refreshToken = signRefreshToken(user.id)
    const expiryTime = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
    await prisma.userSession.create({
      data: { userId: user.id, refreshToken, expiryTime },
    })
    await userClient.lastLogin(user.id)

    res.json({
      accessToken: signAccessToken(payload),
      refreshToken,
      user,
    })
  } catch (e) {
    const err = e as Error & { status?: number }
    if (err.status === 401) return next(new ApiError('Invalid email or password', 401))
    next(e)
  }
})

authRouter.post('/refresh', async (req, res, next) => {
  try {
    const { refreshToken } = z.object({ refreshToken: z.string() }).parse(req.body)
    const payload = verifyRefreshToken(refreshToken)
    const session = await prisma.userSession.findFirst({
      where: { refreshToken, userId: payload.sub, expiryTime: { gt: new Date() } },
    })
    if (!session) throw new ApiError('Invalid session', 401)
    const { user } = await userClient.getUser(payload.sub)
    res.json({
      accessToken: signAccessToken({ sub: user.id, email: user.email, role: user.role }),
    })
  } catch (e) {
    next(e)
  }
})

authRouter.post('/logout', async (req, res, next) => {
  try {
    const { refreshToken } = z.object({ refreshToken: z.string().optional() }).parse(req.body)
    if (refreshToken) {
      await prisma.userSession.deleteMany({ where: { refreshToken } })
    }
    res.json({ message: 'Logged out' })
  } catch (e) {
    next(e)
  }
})

authRouter.post('/change-password', async (req, res, next) => {
  try {
    const userId = req.headers['x-user-id']
    if (typeof userId !== 'string') throw new ApiError('Authentication required', 401)

    const body = changePasswordSchema.parse(req.body)
    const { user } = await userClient.getUser(userId)

    try {
      await userClient.verifyCredentials(user.email, body.currentPassword)
    } catch (err) {
      const e = err as Error & { status?: number }
      if (e.status === 401) throw new ApiError('Current password is incorrect', 400)
      throw err
    }

    const passwordHash = await bcrypt.hash(body.newPassword, 12)
    await userClient.setPassword(userId, passwordHash)

    await prisma.userSession.deleteMany({ where: { userId } })

    res.json({ message: 'Password changed successfully. Please sign in again.' })
  } catch (e) {
    next(e)
  }
})

authRouter.post('/forgot-password', async (req, res, next) => {
  try {
    const { email } = forgotPasswordSchema.parse(req.body)
    const lookup = await fetch(
      `${process.env.USER_SERVICE_URL || 'http://localhost:3002'}/internal/users/by-email/${encodeURIComponent(email)}`,
      { headers: { 'x-service-secret': process.env.SERVICE_SECRET || 'dev_service_secret' } },
    )
    if (lookup.ok) {
      const { user } = await lookup.json()
      const token = await createUserToken(user.id, TokenType.password_reset, 2)
      const link = resetPasswordLink(token)
      await sendNotification({
        userId: user.id,
        title: 'Password reset',
        message: 'Password reset requested.',
        notificationType: 'password_reset',
        email: {
          to: user.email,
          subject: 'Reset your IgnisSafe Pro password',
          html: `<p><a href="${link}">Reset password</a></p>`,
        },
      })
    }
    res.json({ message: 'If the account exists, a reset email was sent.' })
  } catch (e) {
    next(e)
  }
})

authRouter.post('/reset-password', async (req, res, next) => {
  try {
    const body = resetPasswordSchema.parse(req.body)
    const record = await consumeToken(body.token, TokenType.password_reset)
    if (!record) throw new ApiError('Invalid or expired token', 400)
    const passwordHash = await bcrypt.hash(body.password, 12)
    await userClient.setPassword(record.userId, passwordHash)
    res.json({ message: 'Password updated' })
  } catch (e) {
    next(e)
  }
})

authRouter.post('/set-password', async (req, res, next) => {
  try {
    const body = setPasswordSchema.parse(req.body)
    const record = await consumeToken(body.token, TokenType.invite)
    if (!record) throw new ApiError('Invalid or expired invite link', 400)
    const passwordHash = await bcrypt.hash(body.password, 12)
    await userClient.setPassword(record.userId, passwordHash)
    await userClient.verifyEmail(record.userId)
    res.json({ message: 'Password set. You can now sign in.' })
  } catch (e) {
    next(e)
  }
})

authRouter.post('/internal/invite-token', async (req, res, next) => {
  try {
    if (req.headers['x-service-secret'] !== (process.env.SERVICE_SECRET || 'dev_service_secret')) {
      return res.status(403).json({ error: { message: 'Forbidden' } })
    }
    const { userId, email, firstName, role } = req.body
    const token = await createUserToken(userId, TokenType.invite, 72)
    const link = inviteEmailLink(token)
    await sendNotification({
      userId,
      title: 'Welcome to IgnisSafe Pro',
      message: 'Set your password to activate your account.',
      notificationType: 'invite',
      email: {
        to: email,
        subject: 'Set your IgnisSafe Pro password',
        html: `<p>Hello ${firstName},</p><p>Your ${role} account is ready.</p><p><a href="${link}">Set your password</a></p>`,
      },
    })
    res.json({ ok: true })
  } catch (e) {
    next(e)
  }
})
