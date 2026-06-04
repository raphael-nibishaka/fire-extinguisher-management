import assert from 'node:assert/strict'
import { UserRole, ADMIN_ROLES } from '../packages/shared/dist/roles.js'

assert.equal(UserRole.USER, 'user')
assert.ok(ADMIN_ROLES.includes(UserRole.ADMIN))
assert.ok(!ADMIN_ROLES.includes(UserRole.USER))
console.log('auth-rbac tests passed')
