<#
.SYNOPSIS
  Importa vídeos reais para um bucket privado do Supabase e gera o SQL de
  registro em investfacil.video_assets, de forma idempotente.

.DESCRIPTION
  Requer SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no ambiente. Nunca grave a
  service role no repositório, no app ou em logs. O bucket público existente
  não é alterado. O script não sobrescreve objetos: em conflito, mantém o que
  já está no Storage.

.EXAMPLE
  ./scripts/media/import-private-videos.ps1 -Manifest ./scripts/media/videos.example.json -ConfirmAuthorization
#>
[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)]
    [string] $Manifest,
    [switch] $ConfirmAuthorization
)

$ErrorActionPreference = "Stop"

function Fail([string] $message) {
    Write-Error $message
    exit 1
}

function Escape-Path([string] $path) {
    return (($path -split "/") | ForEach-Object { [uri]::EscapeDataString($_) }) -join "/"
}

function Sql-Quote([string] $value) {
    return "'" + $value.Replace("'", "''") + "'"
}

if (-not $ConfirmAuthorization) {
    Fail "Confirme a autorização de uso dos vídeos com -ConfirmAuthorization."
}
if (-not $env:SUPABASE_URL) { Fail "Defina SUPABASE_URL." }
if (-not $env:SUPABASE_SERVICE_ROLE_KEY) { Fail "Defina SUPABASE_SERVICE_ROLE_KEY somente no ambiente local." }

$config = Get-Content -LiteralPath $Manifest -Raw | ConvertFrom-Json
$bucket = if ($config.bucket) { $config.bucket } else { "course-videos-private" }
$base = $env:SUPABASE_URL.TrimEnd("/")
$headers = @{
    Authorization = "Bearer $env:SUPABASE_SERVICE_ROLE_KEY"
    apikey        = $env:SUPABASE_SERVICE_ROLE_KEY
}

$unauthorized = @($config.videos | Where-Object { -not $_.authorized })
if ($unauthorized.Count -gt 0) {
    Fail ("Vídeos sem autorização confirmada no manifesto: " +
        (($unauthorized | ForEach-Object { $_.lessonSlug }) -join ", "))
}

Write-Host "Verificando bucket privado '$bucket'..."
try {
    Invoke-RestMethod -Uri "$base/storage/v1/bucket/$bucket" -Headers $headers -Method Get | Out-Null
    Write-Host "Bucket já existe; reutilizando."
} catch {
    $status = $_.Exception.Response.StatusCode.value__
    if ($status -ne 404 -and $status -ne 400) { throw }
    $body = @{ id = $bucket; name = $bucket; public = $false } | ConvertTo-Json
    Invoke-RestMethod -Uri "$base/storage/v1/bucket" -Headers $headers -Method Post `
        -ContentType "application/json" -Body $body | Out-Null
    Write-Host "Bucket privado criado."
}

$outDir = Join-Path $PSScriptRoot "out"
New-Item -ItemType Directory -Force -Path $outDir | Out-Null
$sqlPath = Join-Path $outDir "video-assets.sql"
$sql = New-Object System.Collections.Generic.List[string]
$sql.Add("-- Gerado por import-private-videos.ps1 em $(Get-Date -Format o)")
$sql.Add("-- Revise antes de aplicar. Upsert por lesson_id; não remove registros.")
$sql.Add("")

$summary = @()
foreach ($video in $config.videos) {
    if (-not (Test-Path -LiteralPath $video.file)) {
        Fail "Arquivo não encontrado: $($video.file)"
    }
    $item = Get-Item -LiteralPath $video.file
    $hash = (Get-FileHash -LiteralPath $video.file -Algorithm SHA256).Hash
    $objectPath = $video.objectPath.TrimStart("/")
    $encoded = Escape-Path $objectPath
    $uri = "$base/storage/v1/object/$bucket/$encoded"

    $uploaded = $true
    try {
        Invoke-RestMethod -Uri $uri -Headers $headers -Method Post `
            -ContentType $video.mime -InFile $item.FullName | Out-Null
    } catch {
        $status = $_.Exception.Response.StatusCode.value__
        if ($status -eq 409 -or $status -eq 400) {
            $uploaded = $false
            Write-Host "Objeto já existe; mantendo sem sobrescrever: $objectPath"
        } else {
            throw
        }
    }

    $duration = if ($video.durationSeconds -and [int]$video.durationSeconds -gt 0) {
        [int]$video.durationSeconds
    } else { "NULL" }

    $sql.Add("INSERT INTO investfacil.video_assets")
    $sql.Add("    (lesson_id, storage_path, status, mime, size_bytes, duration_seconds)")
    $sql.Add("SELECT id, $(Sql-Quote $objectPath), 'PUBLISHED', $(Sql-Quote $video.mime),")
    $sql.Add("       $($item.Length), $duration")
    $sql.Add("FROM investfacil.lessons WHERE slug = $(Sql-Quote $video.lessonSlug)")
    $sql.Add("ON CONFLICT (lesson_id) DO UPDATE SET")
    $sql.Add("    storage_path = EXCLUDED.storage_path,")
    $sql.Add("    status = EXCLUDED.status,")
    $sql.Add("    mime = EXCLUDED.mime,")
    $sql.Add("    size_bytes = EXCLUDED.size_bytes,")
    $sql.Add("    duration_seconds = EXCLUDED.duration_seconds,")
    $sql.Add("    updated_at = now();")
    $sql.Add("")

    $summary += [pscustomobject]@{
        lesson      = $video.lessonSlug
        object      = $objectPath
        bytes       = $item.Length
        sha256      = $hash
        uploaded    = $uploaded
    }
}

$sql | Set-Content -LiteralPath $sqlPath -Encoding UTF8

Write-Host ""
Write-Host "Resumo:"
$summary | Format-Table -AutoSize
$summary | ConvertTo-Json | Set-Content -LiteralPath (Join-Path $outDir "import-summary.json") -Encoding UTF8
Write-Host "SQL gerado em: $sqlPath"
Write-Host "Aplique com: psql `$env:DATABASE_URL -f `"$sqlPath`""
