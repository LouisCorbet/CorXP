$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Write-Host '=== CorXP ==='
Write-Host '1. Compiler et tester sur mon telephone'
Write-Host '2. Compiler et publier une nouvelle version'
Write-Host '3. Compiler uniquement (APK release, sans publication)'
$choice = Read-Host 'Choix'
if ($choice -eq '1') {
    & (Join-Path $PSScriptRoot 'build.ps1')
    if (-not $?) { throw 'Test echoue' }
} elseif ($choice -eq '2') {
    $file = Join-Path $root '.corxp.local.json'
    $config = $null
    if (Test-Path $file) { $config = Get-Content -Raw $file | ConvertFrom-Json }
    $target = if ($config -and $config.sshTarget) { [string]$config.sshTarget } else { Read-Host 'SSH : utilisateur@serveur' }
    $dir = if ($config -and $config.remoteDir) { [string]$config.remoteDir } else { Read-Host 'Chemin absolu du dossier server sur le serveur' }
    if (-not $target -or -not $dir) { throw 'Configuration SSH incomplete' }
    $savedPort = if ($config -and $config.sshPort) { [int]$config.sshPort } else { 0 }
    $portLabel = if ($savedPort -ge 1 -and $savedPort -le 65535) { "Port SSH [$savedPort]" } else { 'Port SSH' }
    $portInput = Read-Host $portLabel
    $port = 0
    if ([string]::IsNullOrWhiteSpace($portInput) -and $savedPort -ge 1 -and $savedPort -le 65535) {
        $port = $savedPort
    } elseif (-not [int]::TryParse($portInput, [ref]$port)) {
        throw 'Port SSH invalide : un nombre est attendu'
    }
    if ($port -lt 1 -or $port -gt 65535) { throw 'Port SSH invalide : attendu entre 1 et 65535' }
    @{ sshTarget = $target; remoteDir = $dir; sshPort = $port } | ConvertTo-Json | Set-Content -Encoding utf8 $file
    & (Join-Path $PSScriptRoot 'publish.ps1') -SshTarget $target -RemoteDir $dir -SshPort $port
    if (-not $?) { throw 'Publication echouee' }
} elseif ($choice -eq '3') {
    # Version et versionCode déterminés par l'historique Git du dépôt.
    $commitCount = (& git -C $root rev-list --count HEAD).Trim()
    if ($LASTEXITCODE -ne 0 -or $commitCount -notmatch '^\\d+$') { throw 'Historique Git indisponible' }
    $versionCode = [int]$commitCount
    $tag = (& git -C $root describe --tags --abbrev=0 --match 'v[0-9]*' 2>$null)
    $version = if ($tag -and $tag.Trim() -match '^v(\\d+\\.\\d+\\.\\d+)$') { $Matches[1] } else { "0.1.$versionCode" }
    Write-Host "Version Git : $version (Android $versionCode)"
    & (Join-Path $PSScriptRoot 'build-release.ps1') -Version $version -VersionCode $versionCode
    if (-not $?) { throw 'Compilation release echouee' }
} else {
    throw 'Choisir 1, 2 ou 3'
}
