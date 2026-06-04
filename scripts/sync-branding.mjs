import { copyFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const sources = [
  join(root, 'branding', 'ignisafe-pro-logo.png'),
  join(root, 'logo.png'),
]
const source = sources.find((p) => existsSync(p))

if (!source) {
  console.error('Missing branding/ignisafe-pro-logo.png or logo.png at repo root.')
  process.exit(1)
}

const targets = [
  join(root, 'frontend', 'public', 'branding', 'ignisafe-pro-logo.png'),
]

const servicesDir = join(root, 'services')
if (existsSync(servicesDir)) {
  for (const name of readdirSync(servicesDir, { withFileTypes: true })) {
    if (name.isDirectory()) {
      targets.push(join(servicesDir, name.name, 'assets', 'branding', 'ignisafe-pro-logo.png'))
    }
  }
}

mkdirSync(join(root, 'branding'), { recursive: true })
if (source !== join(root, 'branding', 'ignisafe-pro-logo.png')) {
  copyFileSync(source, join(root, 'branding', 'ignisafe-pro-logo.png'))
}

for (const target of targets) {
  mkdirSync(dirname(target), { recursive: true })
  copyFileSync(join(root, 'branding', 'ignisafe-pro-logo.png'), target)
  console.log(`Copied logo → ${target}`)
}
