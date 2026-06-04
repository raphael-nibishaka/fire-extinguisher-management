import { copyFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const brandingDir = join(root, 'branding')
const target = join(brandingDir, 'ignisafe-pro-logo.png')
const sources = [join(root, 'logo.png'), target]

/** 1×1 PNG — replace with your real logo when available */
const PLACEHOLDER_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
)

mkdirSync(brandingDir, { recursive: true })
const source = sources.find((p) => existsSync(p))
if (!source) {
  writeFileSync(target, PLACEHOLDER_PNG)
  console.warn('No logo found — wrote placeholder branding/ignisafe-pro-logo.png')
} else if (source !== target) {
  copyFileSync(source, target)
  console.log('Created branding/ignisafe-pro-logo.png')
}
console.log('Docker pre-build OK: branding asset present')
