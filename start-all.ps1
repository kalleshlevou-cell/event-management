# Starts the backend API and the frontend dev server together.
# Usage (from the repository root, in PowerShell):
#   .\start-all.ps1
# Stop both with Ctrl+C; each window also closes independently.

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host '==> Installing dependencies (skipped when already present)' -ForegroundColor Cyan
if (-not (Test-Path "$root\backend\node_modules")) { Push-Location "$root\backend"; npm install; Pop-Location }
if (-not (Test-Path "$root\frontend\node_modules")) { Push-Location "$root\frontend"; npm install; Pop-Location }

Write-Host '==> Starting backend on http://localhost:5000' -ForegroundColor Cyan
Start-Process -FilePath 'npm' -ArgumentList 'run','dev' -WorkingDirectory "$root\backend"

Write-Host '==> Starting frontend on http://localhost:5173' -ForegroundColor Cyan
Start-Process -FilePath 'npm' -ArgumentList 'run','dev' -WorkingDirectory "$root\frontend"

Write-Host ''
Write-Host 'Backend:  http://localhost:5000/api/health' -ForegroundColor Green
Write-Host 'Frontend: http://localhost:5173' -ForegroundColor Green
Write-Host 'Admin login: admin@eventbooking.com / admin123' -ForegroundColor Yellow
Write-Host 'User login:  user@eventbooking.com / user123' -ForegroundColor Yellow
