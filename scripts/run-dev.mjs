/**
 * Start gateway + all microservices (loads root .env).
 * Prerequisite: npm run setup:db
 * UI: cd frontend && npm run dev
 */
import { config } from 'dotenv'
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
config({ path: join(root, '.env') })

if (!process.env.DATABASE_URL_AUTH) {
  console.error('Missing .env at repo root. Run: npm run setup:db')
  process.exit(1)
}

const tsxCli = join(root, 'node_modules', 'tsx', 'dist', 'cli.mjs')
if (!existsSync(tsxCli)) {
  console.error('Missing tsx. From repo root run: npm install')
  process.exit(1)
}

const node = process.execPath

const commonEnv = {
  ...process.env,
  SERVICE_SECRET: process.env.SERVICE_SECRET,
  JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET,
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET,
  AUTH_SERVICE_URL: process.env.AUTH_SERVICE_URL || 'http://localhost:3001',
  USER_SERVICE_URL: process.env.USER_SERVICE_URL || 'http://localhost:3002',
  EXT_SERVICE_URL: process.env.EXT_SERVICE_URL || 'http://localhost:3003',
  INSP_SERVICE_URL: process.env.INSP_SERVICE_URL || 'http://localhost:3004',
  MAIN_SERVICE_URL: process.env.MAIN_SERVICE_URL || 'http://localhost:3005',
  COMP_SERVICE_URL: process.env.COMP_SERVICE_URL || 'http://localhost:3006',
  RPT_SERVICE_URL: process.env.RPT_SERVICE_URL || 'http://localhost:3007',
  NOTIFICATION_SERVICE_URL: process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:3008',
  AUDIT_SERVICE_URL: process.env.AUDIT_SERVICE_URL || 'http://localhost:3009',
}

/** @param {{ name: string, cwd: string, args: string[], env?: Record<string, string | undefined> }} spec */
function startService({ name, cwd, args, env = {} }) {
  const child = spawn(node, args, {
    cwd: join(root, cwd),
    env: { ...commonEnv, ...env },
    stdio: 'inherit',
    windowsHide: true,
  })
  child.on('error', (err) => console.error(`[${name}]`, err))
  return child
}

// Plain `tsx` (no watch). Running many `tsx watch` file-watchers concurrently
// starves startup on some machines and leaves services unbound. Set DEV_WATCH=1
// to opt back into watch mode for a lighter set of services.
const useWatch = process.env.DEV_WATCH === '1'
const tsxWatch = useWatch ? [tsxCli, 'watch', 'src/index.ts'] : [tsxCli, 'src/index.ts']

const services = [
  { name: 'gateway', cwd: 'services/gateway', args: ['src/index.js'], env: { PORT: '8080' } },
  { name: 'auth', cwd: 'services/auth-service', args: tsxWatch, env: { PORT: '3001', DATABASE_URL: process.env.DATABASE_URL_AUTH } },
  { name: 'user', cwd: 'services/user-service', args: tsxWatch, env: { PORT: '3002', DATABASE_URL: process.env.DATABASE_URL_USERS } },
  { name: 'ext', cwd: 'services/extinguisher-service', args: tsxWatch, env: { PORT: '3003', DATABASE_URL: process.env.DATABASE_URL_EXT } },
  { name: 'insp', cwd: 'services/inspection-service', args: tsxWatch, env: { PORT: '3004', DATABASE_URL: process.env.DATABASE_URL_INSP } },
  { name: 'main', cwd: 'services/maintenance-service', args: tsxWatch, env: { PORT: '3005', DATABASE_URL: process.env.DATABASE_URL_MAIN } },
  { name: 'comp', cwd: 'services/compliance-service', args: tsxWatch, env: { PORT: '3006', DATABASE_URL: process.env.DATABASE_URL_COMP } },
  { name: 'rpt', cwd: 'services/reporting-service', args: tsxWatch, env: { PORT: '3007', DATABASE_URL: process.env.DATABASE_URL_REPORT } },
  { name: 'notif', cwd: 'services/notification-service', args: tsxWatch, env: { PORT: '3008', DATABASE_URL: process.env.DATABASE_URL_NOTIFY } },
  { name: 'audit', cwd: 'services/audit-service', args: tsxWatch, env: { PORT: '3009', DATABASE_URL: process.env.DATABASE_URL_AUDIT } },
]

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * Stagger startup. Spawning many `tsx watch` processes simultaneously triggers
 * concurrent esbuild compiles that can starve CPU and leave services unbound on
 * Windows. A short delay between launches lets each service bind reliably.
 */
const STAGGER_MS = Number(process.env.DEV_STAGGER_MS) || 1500

const children = []

async function startAll() {
  for (const svc of services) {
    const child = startService(svc)
    children.push(child)
    console.log(`Started ${svc.name}`)
    await sleep(STAGGER_MS)
  }

  console.log('\nAPI gateway: http://localhost:8080/api/health')
  console.log('UI (separate terminal): cd frontend; npm run dev\n')
}

process.on('SIGINT', () => {
  children.forEach((c) => c.kill())
  process.exit(0)
})

startAll()
