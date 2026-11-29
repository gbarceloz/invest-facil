<#
.SYNOPSIS
  Diagnóstico somente leitura da configuração de push. Não envia notificações
  e não imprime secrets.
#>
[CmdletBinding()]
param(
    [string] $MobileDir = ""
)

$ErrorActionPreference = "Stop"
$repo = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
if (-not $MobileDir) {
    $MobileDir = Join-Path (Split-Path -Parent $repo) "lucky-otter\mobile"
}

$failures = 0
function Check([string] $label, [bool] $ok, [string] $detail) {
    $state = if ($ok) { "PASS" } else { "MISSING" }
    Write-Host ("[{0}] {1} — {2}" -f $state, $label, $detail)
    if (-not $ok) { $script:failures++ }
}

Write-Host "Push readiness — $MobileDir"
Write-Host ""

Check "eas.json" (Test-Path (Join-Path $MobileDir "eas.json")) "perfis de build"
Check "google-services.json" (Test-Path (Join-Path $MobileDir "google-services.json")) `
    "arquivo do Firebase no build Android"

$appJsonPath = Join-Path $MobileDir "app.json"
if (Test-Path $appJsonPath) {
    $app = Get-Content $appJsonPath -Raw | ConvertFrom-Json
    $projectId = $app.expo.extra.eas.projectId
    Check "EAS projectId" ([bool]$projectId) "app.json > expo.extra.eas.projectId"
    Check "pacote Android" ($app.expo.android.package -eq "br.com.investfacil.app") `
        "$($app.expo.android.package)"
    Check "expo-notifications" ((Get-Content (Join-Path $MobileDir "package.json") -Raw) -match "expo-notifications") `
        "plugin/dependência"
} else {
    Check "app.json" $false $appJsonPath
}

Check "FCM_PROJECT_ID (ambiente local)" ([bool]$env:FCM_PROJECT_ID) `
    "o valor real deve estar no Render, não aqui"
Check "FCM_SERVICE_ACCOUNT_JSON (ambiente local)" ([bool]$env:FCM_SERVICE_ACCOUNT_JSON) `
    "não imprimir conteúdo"

Write-Host ""
if ($failures -gt 0) {
    Write-Host "$failures item(ns) pendente(s). Veja docs/runbooks/m10-push.md."
    exit 1
}
Write-Host "Configuração local completa. Ainda falta provar entrega real no Android."
