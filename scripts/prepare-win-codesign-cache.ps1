# Fixes electron-builder winCodeSign extract on Windows without Developer Mode.
# The stock 7za extract uses symlinks; -snl- extracts them as files instead (darwin libs — unused on Windows).

$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$sevenZip = Join-Path $root 'node_modules\7zip-bin\win\x64\7za.exe'
$cache = Join-Path $env:LOCALAPPDATA 'electron-builder\Cache\winCodeSign'
$zip = Join-Path $cache 'winCodeSign-2.6.0.7z'
$dest = Join-Path $cache 'winCodeSign-2.6.0'
$url = 'https://github.com/electron-userland/electron-builder-binaries/releases/download/winCodeSign-2.6.0/winCodeSign-2.6.0.7z'

if (-not (Test-Path $sevenZip)) {
  Write-Error "7za not found. Run npm install first."
}

New-Item -ItemType Directory -Force -Path $cache | Out-Null

if (-not (Test-Path $zip)) {
  Write-Host "Downloading winCodeSign..."
  Invoke-WebRequest -Uri $url -OutFile $zip
}

if (Test-Path $dest) {
  Remove-Item $dest -Recurse -Force
}
New-Item -ItemType Directory -Force -Path $dest | Out-Null

Write-Host "Extracting winCodeSign (no symlinks)..."
& $sevenZip x -snl- -bd -y "-o$dest" $zip | Out-Null
if ($LASTEXITCODE -ne 0) {
  Write-Error "7zip extract failed with exit code $LASTEXITCODE"
}

# electron-builder extracts to a random hash folder with -snld; seed copies there too.
Get-ChildItem $cache -Directory | Where-Object { $_.Name -match '^\d+$' } | ForEach-Object {
  Remove-Item $_.FullName -Recurse -Force -ErrorAction SilentlyContinue
}

$seed = Get-ChildItem $cache -Directory | Where-Object { $_.Name -match '^\d+$' } | Select-Object -First 1
if (-not $seed) {
  $seedPath = Join-Path $cache ([string][int64]([DateTime]::UtcNow.Ticks % 1000000000))
  New-Item -ItemType Directory -Force -Path $seedPath | Out-Null
} else {
  $seedPath = $seed.FullName
}

Copy-Item -Path (Join-Path $dest '*') -Destination $seedPath -Recurse -Force
Write-Host "winCodeSign cache ready at $seedPath"
