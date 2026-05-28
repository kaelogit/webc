# Build Windows NSIS installer for WebCell.

$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
Set-Location $root

$devMode = Get-ItemProperty -Path 'HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\AppModelUnlock' -Name AllowDevelopmentWithoutDevLicense -ErrorAction SilentlyContinue
if ($devMode.AllowDevelopmentWithoutDevLicense -ne 1) {
  & (Join-Path $PSScriptRoot 'prepare-win-codesign-cache.ps1')
}

$env:CSC_IDENTITY_AUTO_DISCOVERY = 'false'
npm run build
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

npx electron-builder --win nsis
exit $LASTEXITCODE
