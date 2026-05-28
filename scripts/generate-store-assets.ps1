# Generate Microsoft Store logo sizes from assets/icons/icon.png

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$root = Split-Path $PSScriptRoot -Parent
$source = Join-Path $root 'assets\icons\icon.png'
$outDir = Join-Path $root 'assets\store'

if (-not (Test-Path $source)) {
  Write-Error "Source icon not found: $source"
}

New-Item -ItemType Directory -Force -Path $outDir | Out-Null

$sizes = @(
  @{ Name = 'app-tile-300x300.png'; Width = 300; Height = 300 },
  @{ Name = 'app-tile-150x150.png'; Width = 150; Height = 150 },
  @{ Name = 'app-tile-71x71.png'; Width = 71; Height = 71 },
  @{ Name = 'box-art-1080x1080.png'; Width = 1080; Height = 1080 }
)

function Resize-Png {
  param(
    [string]$InputPath,
    [string]$OutputPath,
    [int]$Width,
    [int]$Height
  )

  $img = [System.Drawing.Image]::FromFile($InputPath)
  try {
    $bmp = New-Object System.Drawing.Bitmap $Width, $Height
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    try {
      $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
      $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
      $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
      $g.Clear([System.Drawing.Color]::FromArgb(15, 15, 19)) # #0f0f13
      $g.DrawImage($img, 0, 0, $Width, $Height)
    } finally {
      $g.Dispose()
    }
    $bmp.Save($OutputPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $bmp.Dispose()
  } finally {
    $img.Dispose()
  }
}

Write-Host "Generating Store logos from $source" -ForegroundColor Cyan
foreach ($size in $sizes) {
  $dest = Join-Path $outDir $size.Name
  Resize-Png -InputPath $source -OutputPath $dest -Width $size.Width -Height $size.Height
  Write-Host "  $($size.Name)" -ForegroundColor Green
}

Write-Host ""
Write-Host "Done. Upload from:" -ForegroundColor Green
Write-Host "  $outDir"
Write-Host ""
Write-Host "Screenshots (1366x768 or 1920x1080) must be captured from the running app." -ForegroundColor Yellow
Write-Host "  Win + Shift + S  ->  save to assets\store\screenshots\"
