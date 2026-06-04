export const UserRole = {
  SUPER_ADMIN: 'super_admin',
  ADMIN: 'admin',
  INSPECTOR: 'inspector',
  USER: 'user',
} as const

export type UserRole = (typeof UserRole)[keyof typeof UserRole]

export const ADMIN_ROLES: UserRole[] = [UserRole.SUPER_ADMIN, UserRole.ADMIN]
