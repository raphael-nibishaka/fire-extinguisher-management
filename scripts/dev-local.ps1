# IgnisSafe Pro — local development bootstrap
# Usage:
#   .\scripts\dev-local.ps1           # Postgres + Mailpit via Docker, then DB setup
#   .\scripts\dev-local.ps1 -NoDocker # DB setup only (you run PostgreSQL yourself)

param(
  [switch]$NoDocker
)

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
Set-Location $Root

function Test-Docker {
  try {
    docker info 2>&1 | Out-Null
    return $LASTEXITCODE -eq 0
  } catch {
    return $false
  }
}

Write-Host "IgnisSafe Pro — local dev bootstrap" -ForegroundColor Cyan

if ($NoDocker) {
  Write-Host "NoDocker: skipping Docker; using .env DATABASE_URL_*" -ForegroundColor Yellow
  node "$Root\scripts\setup-local.mjs"
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
} else {
  if (-not (Test-Docker)) {
    Write-Host ""
    Write-Host "Docker is not running." -ForegroundColor Red
    Write-Host "  Option A: Start Docker Desktop, then re-run: .\scripts\dev-local.ps1"
    Write-Host "  Option B: Install PostgreSQL locally, then: .\scripts\dev-local.ps1 -NoDocker"
    Write-Host ""
    Write-Host "Frontend only (no API):" -ForegroundColor Yellow
    Write-Host "  Set-Location frontend; npm run dev"
    exit 1
  }

  Write-Host "Starting Postgres + Mailpit..." -ForegroundColor Green
  docker compose --env-file .env -f docker/compose.yml up postgres mailpit -d
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

  Write-Host "Waiting for Postgres..." -ForegroundColor Green
  Start-Sleep -Seconds 6

  node "$Root\scripts\setup-local.mjs"
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}

Write-Host ""
Write-Host "Start the full stack from repo root:" -ForegroundColor Green
Write-Host "  npm run dev"
Write-Host ""
Write-Host "  UI:  http://localhost:5173" -ForegroundColor Green
Write-Host "  API: http://localhost:8080/api/health" -ForegroundColor Green
if (-not $NoDocker) {
  Write-Host "  Mailpit: http://localhost:8025 (set SMTP_USE_MAILPIT=true in .env)" -ForegroundColor Green
}
