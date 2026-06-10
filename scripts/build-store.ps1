# Build Microsoft Store APPX package for WebCell.
# Requires: npm install, .env baked at build time via Vite, Partner Center identity in package.json appx section.

$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
Set-Location $root

Write-Host "=== WebCell Store build ===" -ForegroundColor Cyan

Write-Host "Regenerating APPX tile assets from WebCell icon..." -ForegroundColor Cyan
& (Join-Path $PSScriptRoot 'generate-store-assets.ps1')
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

$appxAssets = Join-Path $root 'assets\appx'
$requiredTiles = @(
  'StoreLogo.png',
  'Square44x44Logo.png',
  'Square150x150Logo.png',
  'Wide310x150Logo.png',
  'LargeTile.png'
)
$missingTiles = $requiredTiles | Where-Object { -not (Test-Path (Join-Path $appxAssets $_)) }
if ($missingTiles.Count -gt 0) {
  Write-Host "Missing required APPX tiles:" -ForegroundColor Red
  $missingTiles | ForEach-Object { Write-Host "  $_" -ForegroundColor Red }
  exit 1
}

# Check Developer Mode (recommended)
$devMode = Get-ItemProperty -Path 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\AppModelUnlock' -Name AllowDevelopmentWithoutDevLicense -ErrorAction SilentlyContinue
if ($devMode.AllowDevelopmentWithoutDevLicense -ne 1) {
  Write-Host ""
  Write-Host "Developer Mode is OFF. APPX builds often fail without it." -ForegroundColor Yellow
  Write-Host "Enable: Settings -> Privacy & security -> For developers -> Developer Mode -> On" -ForegroundColor Yellow
  Write-Host "Or run this script in PowerShell as Administrator." -ForegroundColor Yellow
  Write-Host ""
  Write-Host "Attempting cache workaround..."
  & (Join-Path $PSScriptRoot 'prepare-win-codesign-cache.ps1')
}

$iconIco = Join-Path $root 'assets\icons\icon.ico'
if (-not (Test-Path $iconIco)) {
  Write-Host "Missing assets\icons\icon.ico after asset generation." -ForegroundColor Red
  exit 1
}

$env:CSC_IDENTITY_AUTO_DISCOVERY = 'false'
$env:VITE_MS_STORE = 'true'
npm run build
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

npx electron-builder --win appx
if ($LASTEXITCODE -ne 0) {
  Write-Host ""
  Write-Host "APPX build failed. Try:" -ForegroundColor Red
  Write-Host "  1. Enable Developer Mode, then run: npm run dist:store" -ForegroundColor Red
  Write-Host "  2. Open PowerShell as Administrator, cd to webcell, run: npm run dist:store" -ForegroundColor Red
  exit $LASTEXITCODE
}

Write-Host ""
Write-Host "Verifying packaged tile assets..." -ForegroundColor Cyan
& (Join-Path $PSScriptRoot 'verify-store-appx.ps1')
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host ""
Write-Host "Done. Upload the .appx from release\ to Partner Center -> Packages" -ForegroundColor Green
Get-ChildItem (Join-Path $root 'release\*.appx') | ForEach-Object { Write-Host "  $($_.FullName)" }
