# Generate Microsoft Store listing assets and APPX on-device tile logos for WebCell.
# Required for Microsoft Store policy 10.1.1.11 (On Device Tiles) — without these,
# electron-builder falls back to default Electron SampleAppx icons.

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$root = Split-Path $PSScriptRoot -Parent
$sourceCandidates = @(
  (Join-Path $root 'assets\icons\icon.png'),
  (Join-Path $root 'assets\icons\icons\128x128.png')
)
$source = $sourceCandidates | Where-Object { Test-Path $_ } | Select-Object -First 1
$storeDir = Join-Path $root 'assets\store'
$appxDir = Join-Path $root 'assets\appx'
$bgColor = [System.Drawing.Color]::FromArgb(15, 15, 19) # #0f0f13

if (-not $source) {
  Write-Error "No source icon found. Add assets\icons\icon.png (1024x1024) or assets\icons\icons\128x128.png"
}

New-Item -ItemType Directory -Force -Path $storeDir | Out-Null
New-Item -ItemType Directory -Force -Path $appxDir | Out-Null

function New-Canvas {
  param([int]$Width, [int]$Height)

  $bmp = New-Object System.Drawing.Bitmap $Width, $Height
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.Clear($bgColor)
  return @{ Bitmap = $bmp; Graphics = $g }
}

function Save-Png {
  param([System.Drawing.Bitmap]$Bitmap, [string]$OutputPath)

  $Bitmap.Save($OutputPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $Bitmap.Dispose()
}

function Resize-Png {
  param(
    [string]$InputPath,
    [string]$OutputPath,
    [int]$Width,
    [int]$Height
  )

  $img = [System.Drawing.Image]::FromFile($InputPath)
  try {
    $canvas = New-Canvas -Width $Width -Height $Height
    try {
      $canvas.Graphics.DrawImage($img, 0, 0, $Width, $Height)
    } finally {
      $canvas.Graphics.Dispose()
    }
    Save-Png -Bitmap $canvas.Bitmap -OutputPath $OutputPath
  } finally {
    $img.Dispose()
  }
}

function Center-Png {
  param(
    [string]$InputPath,
    [string]$OutputPath,
    [int]$CanvasWidth,
    [int]$CanvasHeight,
    [int]$IconSize
  )

  $img = [System.Drawing.Image]::FromFile($InputPath)
  try {
    $canvas = New-Canvas -Width $CanvasWidth -Height $CanvasHeight
    try {
      $x = [int](($CanvasWidth - $IconSize) / 2)
      $y = [int](($CanvasHeight - $IconSize) / 2)
      $canvas.Graphics.DrawImage($img, $x, $y, $IconSize, $IconSize)
    } finally {
      $canvas.Graphics.Dispose()
    }
    Save-Png -Bitmap $canvas.Bitmap -OutputPath $OutputPath
  } finally {
    $img.Dispose()
  }
}

function Write-ScaledSet {
  param(
    [string]$InputPath,
    [string]$BaseName,
    [int]$BaseWidth,
    [int]$BaseHeight,
    [int[]]$Scales,
    [switch]$CenterIcon,
    [int]$IconSize = 0
  )

  foreach ($scale in $Scales) {
    $w = [int][Math]::Round($BaseWidth * $scale / 100)
    $h = [int][Math]::Round($BaseHeight * $scale / 100)
    $dest = Join-Path $appxDir "$BaseName.scale-$scale.png"
    if ($CenterIcon) {
      $icon = if ($IconSize -gt 0) { [int][Math]::Round($IconSize * $scale / 100) } else { [int][Math]::Min($w, $h) }
      Center-Png -InputPath $InputPath -OutputPath $dest -CanvasWidth $w -CanvasHeight $h -IconSize $icon
    } else {
      Resize-Png -InputPath $InputPath -OutputPath $dest -Width $w -Height $h
    }
    Write-Host "  assets\appx\$BaseName.scale-$scale.png" -ForegroundColor Green
  }
}

$storeSizes = @(
  @{ Name = 'app-tile-300x300.png'; Width = 300; Height = 300 },
  @{ Name = 'app-tile-150x150.png'; Width = 150; Height = 150 },
  @{ Name = 'app-tile-71x71.png'; Width = 71; Height = 71 },
  @{ Name = 'box-art-1080x1080.png'; Width = 1080; Height = 1080 }
)

# electron-builder reads assets/appx/ — all four required or SampleAppx (Electron atom) is used
$appxBase = @(
  @{ Name = 'StoreLogo.png'; Width = 50; Height = 50 },
  @{ Name = 'Square44x44Logo.png'; Width = 44; Height = 44 },
  @{ Name = 'Square150x150Logo.png'; Width = 150; Height = 150 },
  @{ Name = 'Wide310x150Logo.png'; Width = 310; Height = 150; CenterIcon = 150 },
  @{ Name = 'LargeTile.png'; Width = 310; Height = 310; CenterIcon = 248 },
  @{ Name = 'SmallTile.png'; Width = 71; Height = 71 },
  @{ Name = 'BadgeLogo.png'; Width = 24; Height = 24 },
  @{ Name = 'SplashScreen.png'; Width = 620; Height = 300; CenterIcon = 248 }
)

$scales = @(100, 125, 150, 200, 400)

Write-Host "Source icon: $source" -ForegroundColor Cyan
Write-Host ""
Write-Host "Generating Partner Center listing assets" -ForegroundColor Cyan
foreach ($size in $storeSizes) {
  $dest = Join-Path $storeDir $size.Name
  Resize-Png -InputPath $source -OutputPath $dest -Width $size.Width -Height $size.Height
  Write-Host "  assets\store\$($size.Name)" -ForegroundColor Green
}

Write-Host ""
Write-Host "Generating APPX on-device tile assets (required for Store certification)" -ForegroundColor Cyan
foreach ($size in $appxBase) {
  $dest = Join-Path $appxDir $size.Name
  if ($size.CenterIcon) {
    Center-Png -InputPath $source -OutputPath $dest -CanvasWidth $size.Width -CanvasHeight $size.Height -IconSize $size.CenterIcon
  } else {
    Resize-Png -InputPath $source -OutputPath $dest -Width $size.Width -Height $size.Height
  }
  Write-Host "  assets\appx\$($size.Name)" -ForegroundColor Green
}

Write-Host ""
Write-Host "Generating scaled APPX variants (Start menu / high-DPI)" -ForegroundColor Cyan
Write-ScaledSet -InputPath $source -BaseName 'Square150x150Logo' -BaseWidth 150 -BaseHeight 150 -Scales $scales
Write-ScaledSet -InputPath $source -BaseName 'Square44x44Logo' -BaseWidth 44 -BaseHeight 44 -Scales $scales
Write-ScaledSet -InputPath $source -BaseName 'Wide310x150Logo' -BaseWidth 310 -BaseHeight 150 -Scales $scales -CenterIcon -IconSize 150
Write-ScaledSet -InputPath $source -BaseName 'LargeTile' -BaseWidth 310 -BaseHeight 310 -Scales $scales -CenterIcon -IconSize 248
Write-ScaledSet -InputPath $source -BaseName 'SmallTile' -BaseWidth 71 -BaseHeight 71 -Scales $scales

# Unplated variants — used on taskbar / Start without colored plate
$unplated = @(
  @{ Name = 'Square44x44Logo.targetsize-44_altform-unplated.png'; Size = 44 },
  @{ Name = 'Square44x44Logo.targetsize-24_altform-unplated.png'; Size = 24 },
  @{ Name = 'Square44x44Logo.targetsize-16_altform-unplated.png'; Size = 16 }
)
foreach ($item in $unplated) {
  $dest = Join-Path $appxDir $item.Name
  Resize-Png -InputPath $source -OutputPath $dest -Width $item.Size -Height $item.Size
  Write-Host "  assets\appx\$($item.Name)" -ForegroundColor Green
}

Write-Host ""
Write-Host "Generating Windows icon.ico for WebCell.exe..." -ForegroundColor Cyan
node (Join-Path $PSScriptRoot 'generate-win-icon.mjs')
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host ""
Write-Host "Done." -ForegroundColor Green
Write-Host "  Partner Center listing: $storeDir"
Write-Host "  APPX package tiles:     $appxDir"
Write-Host ""
Write-Host "Next: npm run dist:store  then upload release\*.appx to Partner Center" -ForegroundColor Yellow
