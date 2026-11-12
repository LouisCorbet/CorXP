param(
    [Parameter(Mandatory=$true)][string]$Version,
    [Parameter(Mandatory=$true)][int]$VersionCode,
    [Parameter(Mandatory=$true)][string]$SshTarget,
    [string]$RemoteDir = $env:CORXP_SERVER_DIR,
    [string]$Changelog = 'Corrections et améliorations'
)
$ErrorActionPreference = 'Stop'
if ($SshTarget -notmatch '^[a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+$') {
    throw 'SshTarget attendu : utilisateur@serveur'
}
if (-not $RemoteDir) { throw 'Indiquer -RemoteDir ou définir CORXP_SERVER_DIR (chemin du dossier server sur la machine distante)' }
if ($RemoteDir -notmatch '^/[a-zA-Z0-9._/-]+
    throw 'RemoteDir doit être un chemin absolu Linux simple'
}
if (-not (Get-Command ssh -ErrorAction SilentlyContinue) -or -not (Get-Command scp -ErrorAction SilentlyContinue)) {
    throw 'OpenSSH (ssh et scp) requis sur Windows'
}

$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
& (Join-Path $PSScriptRoot 'build-release.ps1') -Version $Version -VersionCode $VersionCode
if ($LASTEXITCODE -and $LASTEXITCODE -ne 0) { throw 'Compilation impossible' }
$apkName = "CorXP-$Version.apk"
$apk = Join-Path $repoRoot "dist\$apkName"
if (-not (Test-Path $apk)) { throw 'APK manquant après compilation' }

$hash = (Get-FileHash -Path $apk -Algorithm SHA256).Hash.ToLowerInvariant()
$manifest = @{
    version = $Version
    versionCode = $VersionCode
    url = "https://app.louiscorbet.fr/releases/$apkName"
    sha256 = $hash
    changelog = $Changelog
}
$temporaryManifest = Join-Path ([IO.Path]::GetTempPath()) ("corxp-latest-" + [guid]::NewGuid().ToString('N') + '.json')
$manifest | ConvertTo-Json -Depth 4 | Set-Content -Path $temporaryManifest -Encoding utf8

try {
    & ssh $SshTarget "mkdir -p '$RemoteDir/releases' '$RemoteDir/updates'"
    if ($LASTEXITCODE -ne 0) { throw 'Création des répertoires distants échouée' }

    & scp $apk "$($SshTarget):$RemoteDir/releases/$apkName"
    if ($LASTEXITCODE -ne 0) { throw 'Envoi APK échoué' }

    # Upload temporaire, puis déplacement atomique : pas de manifeste pointant sur un APK incomplet.
    & scp $temporaryManifest "$($SshTarget):$RemoteDir/updates/.latest.json.tmp"
    if ($LASTEXITCODE -ne 0) { throw 'Envoi manifest échoué' }
    & ssh $SshTarget "mv -f '$RemoteDir/updates/.latest.json.tmp' '$RemoteDir/updates/latest.json'"
    if ($LASTEXITCODE -ne 0) { throw 'Activation manifest échouée' }

    Write-Host "Publication terminée : https://app.louiscorbet.fr"
    Write-Host "SHA-256 : $hash"
}
finally {
    Remove-Item $temporaryManifest -ErrorAction SilentlyContinue
}
 -or $RemoteDir.Contains('..')) {
    throw 'RemoteDir doit être un chemin absolu Linux simple'
}
if (-not (Get-Command ssh -ErrorAction SilentlyContinue) -or -not (Get-Command scp -ErrorAction SilentlyContinue)) {
    throw 'OpenSSH (ssh et scp) requis sur Windows'
}

$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
& (Join-Path $PSScriptRoot 'build-release.ps1') -Version $Version -VersionCode $VersionCode
if ($LASTEXITCODE -and $LASTEXITCODE -ne 0) { throw 'Compilation impossible' }
$apkName = "CorXP-$Version.apk"
$apk = Join-Path $repoRoot "dist\$apkName"
if (-not (Test-Path $apk)) { throw 'APK manquant après compilation' }

$hash = (Get-FileHash -Path $apk -Algorithm SHA256).Hash.ToLowerInvariant()
$manifest = @{
    version = $Version
    versionCode = $VersionCode
    url = "https://app.louiscorbet.fr/releases/$apkName"
    sha256 = $hash
    changelog = $Changelog
}
$temporaryManifest = Join-Path ([IO.Path]::GetTempPath()) ("corxp-latest-" + [guid]::NewGuid().ToString('N') + '.json')
$manifest | ConvertTo-Json -Depth 4 | Set-Content -Path $temporaryManifest -Encoding utf8

try {
    & ssh $SshTarget "mkdir -p '$RemoteDir/releases' '$RemoteDir/updates'"
    if ($LASTEXITCODE -ne 0) { throw 'Création des répertoires distants échouée' }

    & scp $apk "$($SshTarget):$RemoteDir/releases/$apkName"
    if ($LASTEXITCODE -ne 0) { throw 'Envoi APK échoué' }

    # Upload temporaire, puis déplacement atomique : pas de manifeste pointant sur un APK incomplet.
    & scp $temporaryManifest "$($SshTarget):$RemoteDir/updates/.latest.json.tmp"
    if ($LASTEXITCODE -ne 0) { throw 'Envoi manifest échoué' }
    & ssh $SshTarget "mv -f '$RemoteDir/updates/.latest.json.tmp' '$RemoteDir/updates/latest.json'"
    if ($LASTEXITCODE -ne 0) { throw 'Activation manifest échouée' }

    Write-Host "Publication terminée : https://app.louiscorbet.fr"
    Write-Host "SHA-256 : $hash"
}
finally {
    Remove-Item $temporaryManifest -ErrorAction SilentlyContinue
}
