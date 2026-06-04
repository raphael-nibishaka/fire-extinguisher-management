/**
 * Stop local Node dev processes (gateway, services, Vite) by listening port.
 * Does not stop Docker containers — use docker compose down for those.
 */
import { spawnSync } from 'node:child_process'

const ports = [5173, 8080, 3001, 3002, 3003, 3004, 3005, 3006, 3007, 3008, 3009]

if (process.platform === 'win32') {
  const portList = ports.join(',')
  const script = `
$ports = @(${portList})
$pids = Get-NetTCPConnection -LocalPort $ports -State Listen -ErrorAction SilentlyContinue |
  Select-Object -ExpandProperty OwningProcess -Unique
if (-not $pids) { Write-Host 'No local dev listeners found on ports:' $ports; exit 0 }
foreach ($listenerPid in $pids) {
  $p = Get-Process -Id $listenerPid -ErrorAction SilentlyContinue
  if ($p -and $p.ProcessName -eq 'node') {
    Write-Host "Stopping node (PID $listenerPid) on dev port..."
    Stop-Process -Id $listenerPid -Force -ErrorAction SilentlyContinue
  }
}
Write-Host 'Done.'
`
  const r = spawnSync('powershell', ['-NoProfile', '-Command', script], { stdio: 'inherit', encoding: 'utf8' })
  process.exit(r.status ?? 1)
} else {
  for (const port of ports) {
    spawnSync('sh', ['-c', `lsof -ti :${port} | xargs -r kill -9 2>/dev/null || true`], { stdio: 'inherit' })
  }
  console.log('Done.')
}
