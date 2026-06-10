# Verify APPX contains custom WebCell tiles (not electron-builder SampleAppx defaults).

param(
  [string]$AppxPath = ''
)

$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent

if (-not $AppxPath) {
  $candidates = Get-ChildItem (Join-Path $root 'release\*.appx') -ErrorAction SilentlyContinue | Sort-Object LastWriteTime -Descending
  if ($candidates.Count -eq 0) {
    Write-Error "No .appx found in release\. Run: npm run dist:store"
  }
  $AppxPath = $candidates[0].FullName
}

if (-not (Test-Path $AppxPath)) {
  Write-Error "APPX not found: $AppxPath"
}

$required = @(
  'StoreLogo.png',
  'Square44x44Logo.png',
  'Square150x150Logo.png',
  'Wide310x150Logo.png',
  'LargeTile.png'
)

$temp = Join-Path $env:TEMP ("webcell-appx-verify-" + [guid]::NewGuid().ToString('n'))
New-Item -ItemType Directory -Force -Path $temp | Out-Null

try {
  Write-Host "Verifying: $AppxPath" -ForegroundColor Cyan
  $zipCopy = Join-Path $temp 'package.zip'
  Copy-Item -Path $AppxPath -Destination $zipCopy
  Expand-Archive -Path $zipCopy -DestinationPath $temp -Force

  $assetsDir = Join-Path $temp 'assets'
  if (-not (Test-Path $assetsDir)) {
    Write-Error "APPX has no assets folder - tile icons were not bundled."
  }

  $missing = @()
  foreach ($name in $required) {
    $file = Join-Path $assetsDir $name
    if (-not (Test-Path $file)) {
      $missing += $name
      continue
    }
    if ((Get-Item $file).Length -lt 200) {
      $missing += "$name [too small]"
    }
  }

  if ($missing.Count -gt 0) {
    Write-Host ""
    Write-Host "FAIL - missing or invalid tile assets in APPX:" -ForegroundColor Red
    $missing | ForEach-Object { Write-Host "  - $_" -ForegroundColor Red }
    Write-Host ""
    Write-Host "Run: powershell -File scripts/generate-store-assets.ps1" -ForegroundColor Yellow
    Write-Host "Then rebuild: npm run dist:store" -ForegroundColor Yellow
    exit 1
  }

  $manifest = Join-Path $temp 'AppxManifest.xml'
  if (Test-Path $manifest) {
    $xml = Get-Content $manifest -Raw
    if ($xml -match 'SampleAppx') {
      Write-Host ""
      Write-Host "FAIL - AppxManifest still references SampleAppx (Electron default icons)." -ForegroundColor Red
      exit 1
    }
  }

  $assetCount = (Get-ChildItem $assetsDir -File).Count
  Write-Host ""
  Write-Host "PASS - $assetCount tile assets bundled; required logos present." -ForegroundColor Green
  Write-Host "Upload this package to Partner Center:" -ForegroundColor Green
  Write-Host "  $AppxPath" -ForegroundColor White
}
finally {
  Remove-Item -Recurse -Force $temp -ErrorAction SilentlyContinue
}
