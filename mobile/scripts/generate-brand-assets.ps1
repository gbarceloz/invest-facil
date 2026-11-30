# Gera os assets de marca do Invest Fácil (ícone, adaptive icon, splash e favicon).
# Requer Windows PowerShell 5.1+ com System.Drawing (incluído no Windows).
# Uso: powershell -ExecutionPolicy Bypass -File scripts/generate-brand-assets.ps1

Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $PSScriptRoot
$brandDir = Join-Path $root "assets\brand"
New-Item -ItemType Directory -Force -Path $brandDir | Out-Null

$accent = [System.Drawing.ColorTranslator]::FromHtml("#FACC15")
$accentDark = [System.Drawing.ColorTranslator]::FromHtml("#EAB308")
$background = [System.Drawing.ColorTranslator]::FromHtml("#090909")

function New-Canvas {
    param(
        [int]$Size,
        [System.Drawing.Color]$Color
    )
    $bitmap = New-Object System.Drawing.Bitmap $Size, $Size, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
    $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
    $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
    $graphics.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $graphics.Clear($Color)
    return @($bitmap, $graphics)
}

function Add-Mark {
    param(
        [System.Drawing.Graphics]$Graphics,
        [double]$Scale,
        [double]$OffsetX,
        [double]$OffsetY,
        [System.Drawing.Color]$Primary,
        [System.Drawing.Color]$Secondary
    )

    $points1 = @(
        [System.Drawing.PointF]::new([float](9 * $Scale + $OffsetX), [float](14.8 * $Scale + $OffsetY)),
        [System.Drawing.PointF]::new([float](29 * $Scale + $OffsetX), [float](5.2 * $Scale + $OffsetY)),
        [System.Drawing.PointF]::new([float](29 * $Scale + $OffsetX), [float](12.6 * $Scale + $OffsetY)),
        [System.Drawing.PointF]::new([float](28 * $Scale + $OffsetX), [float](15.5 * $Scale + $OffsetY)),
        [System.Drawing.PointF]::new([float](26 * $Scale + $OffsetX), [float](16.5 * $Scale + $OffsetY)),
        [System.Drawing.PointF]::new([float](9 * $Scale + $OffsetX), [float](22.5 * $Scale + $OffsetY))
    )

    $points2 = @(
        [System.Drawing.PointF]::new([float](9 * $Scale + $OffsetX), [float](23.7 * $Scale + $OffsetY)),
        [System.Drawing.PointF]::new([float](23 * $Scale + $OffsetX), [float](17.8 * $Scale + $OffsetY)),
        [System.Drawing.PointF]::new([float](23 * $Scale + $OffsetX), [float](25.0 * $Scale + $OffsetY)),
        [System.Drawing.PointF]::new([float](22 * $Scale + $OffsetX), [float](27.7 * $Scale + $OffsetY)),
        [System.Drawing.PointF]::new([float](20 * $Scale + $OffsetX), [float](28.9 * $Scale + $OffsetY)),
        [System.Drawing.PointF]::new([float](9 * $Scale + $OffsetX), [float](33.0 * $Scale + $OffsetY))
    )

    $points3 = @(
        [System.Drawing.PointF]::new([float](9 * $Scale + $OffsetX), [float](14.8 * $Scale + $OffsetY)),
        [System.Drawing.PointF]::new([float](12.8 * $Scale + $OffsetX), [float](13.2 * $Scale + $OffsetY)),
        [System.Drawing.PointF]::new([float](12.8 * $Scale + $OffsetX), [float](33.8 * $Scale + $OffsetY)),
        [System.Drawing.PointF]::new([float](9 * $Scale + $OffsetX), [float](35.2 * $Scale + $OffsetY))
    )

    $brush = New-Object System.Drawing.SolidBrush $Primary
    $brushDark = New-Object System.Drawing.SolidBrush $Secondary

    $Graphics.FillPolygon($brush, $points1)
    $Graphics.FillPolygon($brush, $points2)
    $Graphics.FillPolygon($brushDark, $points3)

    $brush.Dispose()
    $brushDark.Dispose()
}

function Save-Png {
    param(
        [System.Drawing.Bitmap]$Bitmap,
        [System.Drawing.Graphics]$Graphics,
        [string]$Path
    )
    $Graphics.Dispose()
    $Bitmap.Save($Path, [System.Drawing.Imaging.ImageFormat]::Png)
    $Bitmap.Dispose()
}

# Ícone principal 1024x1024 (fundo preto; o launcher aplica a máscara).
$canvas = New-Canvas -Size 1024 -Color $background
Add-Mark -Graphics $canvas[1] -Scale 24 -OffsetX 56 -OffsetY 27 -Primary $accent -Secondary $accentDark
Save-Png -Bitmap $canvas[0] -Graphics $canvas[1] -Path (Join-Path $brandDir "icon.png")

# Foreground do adaptive icon (transparente, dentro da área segura).
$canvas = New-Canvas -Size 1024 -Color ([System.Drawing.Color]::Transparent)
Add-Mark -Graphics $canvas[1] -Scale 16 -OffsetX 208 -OffsetY 189 -Primary $accent -Secondary $accentDark
Save-Png -Bitmap $canvas[0] -Graphics $canvas[1] -Path (Join-Path $brandDir "adaptive-icon.png")

# Monochrome (branco; o Android aplica o tint).
$white = [System.Drawing.Color]::White
$canvas = New-Canvas -Size 1024 -Color ([System.Drawing.Color]::Transparent)
Add-Mark -Graphics $canvas[1] -Scale 16 -OffsetX 208 -OffsetY 189 -Primary $white -Secondary $white
Save-Png -Bitmap $canvas[0] -Graphics $canvas[1] -Path (Join-Path $brandDir "monochrome-icon.png")

# Splash 512x512 com marca e assinatura.
$canvas = New-Canvas -Size 512 -Color ([System.Drawing.Color]::Transparent)
Add-Mark -Graphics $canvas[1] -Scale 9 -OffsetX 85 -OffsetY 28 -Primary $accent -Secondary $accentDark
$font = New-Object System.Drawing.Font "Segoe UI", 34, ([System.Drawing.FontStyle]::Bold)
$textBrush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::White)
$accentBrush = New-Object System.Drawing.SolidBrush $accent
$graphics = $canvas[1]
$facil = "F" + [char]0x00E1 + "cil"
$investWidth = $graphics.MeasureString("Invest", $font).Width
$facilWidth = $graphics.MeasureString($facil, $font).Width
$textX = (512 - ($investWidth + $facilWidth)) / 2
$graphics.DrawString("Invest", $font, $textBrush, [float]$textX, 350)
$graphics.DrawString($facil, $font, $accentBrush, [float]($textX + $investWidth), 350)
$font.Dispose()
$textBrush.Dispose()
$accentBrush.Dispose()
Save-Png -Bitmap $canvas[0] -Graphics $graphics -Path (Join-Path $brandDir "splash.png")

# Favicon 64x64.
$canvas = New-Canvas -Size 64 -Color $background
Add-Mark -Graphics $canvas[1] -Scale 1.55 -OffsetX 1 -OffsetY 4 -Primary $accent -Secondary $accentDark
Save-Png -Bitmap $canvas[0] -Graphics $canvas[1] -Path (Join-Path $brandDir "favicon.png")

Write-Output "Assets gerados em $brandDir"
