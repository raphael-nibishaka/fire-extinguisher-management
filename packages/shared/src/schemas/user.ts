import { z } from 'zod'
import { UserRole } from '../roles.js'

export const inviteAdminSchema = z.object({
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  email: z.string().email(),
})

export const inviteInspectorSchema = inviteAdminSchema

export const updateProfileSchema = z.object({
  firstName: z.string().min(1).max(100).optional(),
  lastName: z.string().min(1).max(100).optional(),
  phoneNumber: z.string().max(30).optional(),
})

export const userResponseSchema = z.object({
  id: z.string().uuid(),
  firstName: z.string(),
  lastName: z.string(),
  email: z.string().email(),
  role: z.enum([
    UserRole.SUPER_ADMIN,
    UserRole.ADMIN,
    UserRole.INSPECTOR,
    UserRole.USER,
  ]),
  emailVerified: z.boolean(),
  isActive: z.boolean(),
  profilePicture: z.string().nullable().optional(),
})

export type UserResponse = z.infer<typeof userResponseSchema>
