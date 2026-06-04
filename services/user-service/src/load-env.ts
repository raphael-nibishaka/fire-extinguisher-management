import { config } from 'dotenv'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const repoRoot = join(dirname(fileURLToPath(import.meta.url)), '../../..')
const envFile = join(repoRoot, '.env')
if (existsSync(envFile)) {
  config({ path: envFile })
}
