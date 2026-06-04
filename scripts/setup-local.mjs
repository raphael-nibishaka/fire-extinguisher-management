/**
 * Bootstrap databases and deps for local Node dev (no Docker for app services).
 * Requires: PostgreSQL running locally, nine DBs created, .env with DATABASE_URL_* set.
 *
 * Env:
 *   SKIP_NPM_INSTALL=1  — skip root npm install (use when Vite is running / EBUSY on Windows)
 */
import { config } from 'dotenv'
import { execSync, spawnSync } from 'node:child_process'
import { existsSync, readdirSync, unlinkSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
config({ path: join(root, '.env') })

const dbEnvKeys = [
  'DATABASE_URL_AUTH',
  'DATABASE_URL_USERS',
  'DATABASE_URL_EXT',
  'DATABASE_URL_INSP',
  'DATABASE_URL_MAIN',
  'DATABASE_URL_COMP',
  'DATABASE_URL_REPORT',
  'DATABASE_URL_NOTIFY',
  'DATABASE_URL_AUDIT',
]

const missing = dbEnvKeys.filter((k) => !process.env[k]?.trim())
if (missing.length) {
  console.error('Missing in .env:', missing.join(', '))
  console.error('Copy .env.example → .env and set DATABASE_URL_* to your local Postgres.')
  process.exit(1)
}

function portFromUrl(url) {
  const match = url.match(/@[^/]+:(\d+)\//)
  return match ? Number(match[1]) : 5432
}

function dockerPostgresPublishedPort() {
  const names = ['ignisafe-postgres-1', 'restful-application-postgres-1']
  for (const name of names) {
    const r = spawnSync('docker', ['port', name, '5432/tcp'], { encoding: 'utf8' })
    if (r.status === 0) {
      const host = r.stdout.trim().split('\n')[0]
      const m = host.match(/:(\d+)$/)
      if (m) return Number(m[1])
    }
  }
  return null
}

const sampleUrl = process.env.DATABASE_URL_AUTH
const envPort = portFromUrl(sampleUrl)
const dockerPort = dockerPostgresPublishedPort()

if (dockerPort && dockerPort !== envPort) {
  console.error('')
  console.error(`Port mismatch: Docker Postgres is on localhost:${dockerPort}`)
  console.error(`but DATABASE_URL_* in .env use port ${envPort}.`)
  console.error('')
  console.error(`Fix: set all DATABASE_URL_* to localhost:${dockerPort} and POSTGRES_PUBLISHED_PORT=${dockerPort}`)
  console.error('Then: docker compose --env-file .env -f docker/compose.yml up postgres -d')
  process.exit(1)
}

const node = process.execPath
const prismaCli = join(root, 'node_modules', 'prisma', 'build', 'index.js')
const tsxCli = join(root, 'node_modules', 'tsx', 'dist', 'cli.mjs')

const services = [
  { dir: 'auth-service', dbKey: 'DATABASE_URL_AUTH' },
  { dir: 'user-service', dbKey: 'DATABASE_URL_USERS', seed: true },
  { dir: 'extinguisher-service', dbKey: 'DATABASE_URL_EXT', seed: true },
  { dir: 'inspection-service', dbKey: 'DATABASE_URL_INSP' },
  { dir: 'maintenance-service', dbKey: 'DATABASE_URL_MAIN' },
  { dir: 'compliance-service', dbKey: 'DATABASE_URL_COMP' },
  { dir: 'reporting-service', dbKey: 'DATABASE_URL_REPORT' },
  { dir: 'notification-service', dbKey: 'DATABASE_URL_NOTIFY' },
  { dir: 'audit-service', dbKey: 'DATABASE_URL_AUDIT' },
]

function printDbHelp() {
  console.error('')
  console.error('Database step failed (often P1000 Authentication failed).')
  console.error('')
  if (envPort === 5432) {
    console.error('Windows often runs PostgreSQL on port 5432 — that is NOT Docker.')
    console.error('Use Docker on port 5433: POSTGRES_PUBLISHED_PORT=5433 and DATABASE_URL_* @localhost:5433')
  }
  if (dockerPort) {
    console.error(`Docker Postgres is on localhost:${dockerPort} — DATABASE_URL_* must use the same port.`)
  } else {
    console.error('Start Docker Postgres: docker compose --env-file .env -f docker/compose.yml up postgres -d')
  }
  console.error('')
}

function printFileLockHelp() {
  console.error('')
  console.error('Prisma could not replace query_engine-windows.dll.node (EPERM / file lock).')
  console.error('')
  console.error('Stop anything using the services, then retry setup:db:')
  console.error('  • npm run dev:stop   (kills orphaned gateway/services/Vite on Windows)')
  console.error('  • Ctrl+C in any terminal still running npm run dev')
  console.error('  • docker compose ... down   (only if app containers are up; not required for EPERM)')
  console.error('')
}

function isRetriableFileLock(err) {
  const text = [err?.message, err?.stdout, err?.stderr].filter(Boolean).join('\n')
  return /EPERM|EBUSY|operation not permitted/i.test(text)
}

function sleepSync(ms) {
  const end = Date.now() + ms
  while (Date.now() < end) {
    /* wait for Windows file locks to clear */
  }
}

function clearStalePrismaEngine(cwd) {
  const genDir = join(cwd, 'src', 'generated', 'prisma')
  if (!existsSync(genDir)) return
  for (const name of readdirSync(genDir)) {
    if (!name.includes('query_engine') && !name.endsWith('.tmp')) continue
    try {
      unlinkSync(join(genDir, name))
    } catch {
      /* still locked — dev:stop should have run first */
    }
  }
}

function runExec(step, args, cwd, env = process.env, { capture = false } = {}) {
  const result = spawnSync(node, args, {
    cwd,
    env,
    encoding: 'utf8',
    stdio: capture ? ['inherit', 'pipe', 'pipe'] : 'inherit',
  })
  if (capture) {
    if (result.stdout) process.stdout.write(result.stdout)
    if (result.stderr) process.stderr.write(result.stderr)
  }
  if (result.status === 0) return

  const err = new Error(`exit ${result.status ?? 'unknown'}`)
  err.stdout = result.stdout
  err.stderr = result.stderr
  throw err
}

function shouldRetryPrismaGenerate(err) {
  if (isRetriableFileLock(err)) return true
  return process.platform === 'win32'
}

function runWithRetry(step, args, cwd, env, { retries = 5, delayMs = 2000 } = {}) {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      runExec(step, args, cwd, env, { capture: true })
      return
    } catch (err) {
      if (attempt >= retries || !shouldRetryPrismaGenerate(err)) throw err
      console.warn(
        `\n${step}: failed (attempt ${attempt}/${retries}), retrying in ${delayMs / 1000}s...`,
      )
      if (attempt === 1) printFileLockHelp()
      sleepSync(delayMs)
    }
  }
}

function run(step, cmd, cwd, env = process.env) {
  try {
    execSync(cmd, { cwd, env, stdio: 'inherit', shell: true })
  } catch (err) {
    console.error(`\nFailed step: ${step}`)
    if (isRetriableFileLock(err)) {
      printFileLockHelp()
    } else if (step.includes('prisma') || step.includes('seed')) {
      printDbHelp()
    } else if (String(err?.message ?? '').includes('EBUSY') || err?.status === 4294963214) {
      console.error('File lock (EBUSY): stop `npm run dev` and the Vite frontend, then retry.')
      console.error('Or run: $env:SKIP_NPM_INSTALL=1; npm run setup:local')
    }
    process.exit(1)
  }
}

function runPrisma(step, prismaArgs, cwd, env) {
  if (!existsSync(prismaCli)) {
    console.error('Missing prisma CLI. From repo root run: npm install')
    process.exit(1)
  }
  try {
    if (step.endsWith('prisma generate')) {
      runWithRetry(step, [prismaCli, ...prismaArgs], cwd, env)
    } else {
      runExec(step, [prismaCli, ...prismaArgs], cwd, env)
    }
  } catch (err) {
    console.error(`\nFailed step: ${step}`)
    if (isRetriableFileLock(err)) {
      printFileLockHelp()
    } else {
      printDbHelp()
    }
    process.exit(1)
  }
}

const skipInstall =
  process.argv.includes('--skip-install') ||
  process.env.SKIP_NPM_INSTALL === '1' ||
  process.env.SKIP_NPM_INSTALL === 'true'

if (!skipInstall) {
  console.log('Installing workspace dependencies...')
  try {
    execSync('npm install', { cwd: root, stdio: 'inherit', shell: true })
  } catch {
    if (existsSync(join(root, 'node_modules'))) {
      console.warn('npm install failed (often EBUSY while Vite is running) — continuing with existing node_modules.')
    } else {
      console.error('npm install failed and node_modules is missing. Stop the frontend dev server and retry.')
      process.exit(1)
    }
  }
} else {
  console.log('Skipping npm install (SKIP_NPM_INSTALL).')
}

console.log('Syncing branding...')
run('sync-branding', 'node scripts/sync-branding.mjs', root)

console.log('Building @fems/shared...')
run('build shared', 'npm run build:shared', root)

if (dockerPort) {
  console.log(`Using Docker Postgres on localhost:${dockerPort}`)
}

const skipDevStop =
  process.argv.includes('--no-stop-dev') || process.env.SKIP_DEV_STOP === '1'

if (process.platform === 'win32' && !skipDevStop) {
  console.log('Stopping local dev listeners (if any)...')
  spawnSync(node, [join(root, 'scripts', 'stop-local-dev.mjs')], { cwd: root, stdio: 'inherit' })
  sleepSync(1500)
}

for (const svc of services) {
  const cwd = join(root, 'services', svc.dir)
  const schema = join(cwd, 'prisma', 'schema.prisma')
  if (!existsSync(schema)) continue

  const env = { ...process.env, DATABASE_URL: process.env[svc.dbKey], PORT: process.env.PORT }
  console.log(`\n--- ${svc.dir} ---`)
  clearStalePrismaEngine(cwd)
  runPrisma(`${svc.dir} prisma generate`, ['generate'], cwd, env)
  runPrisma(`${svc.dir} db push`, ['db', 'push', '--accept-data-loss', '--skip-generate'], cwd, env)
  if (svc.seed) {
    if (!existsSync(tsxCli)) {
      console.error('Missing tsx. From repo root run: npm install')
      process.exit(1)
    }
    try {
      runExec(`${svc.dir} seed`, [tsxCli, 'prisma/seed.ts'], cwd, env)
    } catch {
      console.error(`\nFailed step: ${svc.dir} seed`)
      printDbHelp()
      process.exit(1)
    }
  }
}

console.log('\nLocal setup complete. Start the stack: npm run dev')
console.log('  API: npm run dev  →  http://localhost:8080/api/health')
console.log('  UI:  cd frontend; npm run dev  →  http://localhost:5173')
