param(
    [Parameter(Mandatory=$true)][string]$Version,
    [Parameter(Mandatory=$true)][int]$VersionCode
)
$ErrorActionPreference = 'Stop'

if ($Version -notmatch '^\d+\.\d+\.\d+$') { throw 'Version attendue : x.y.z' }
if ($VersionCode -lt 1) { throw 'VersionCode doit être supérieur à 0' }

foreach ($key in @('CORXP_KEYSTORE_FILE', 'CORXP_KEYSTORE_PASSWORD', 'CORXP_KEY_ALIAS', 'CORXP_KEY_PASSWORD')) {
    if (-not [Environment]::GetEnvironmentVariable($key)) {
        throw "Variable de signature manquante : $key"
    }
}
if (-not (Test-Path $env:CORXP_KEYSTORE_FILE)) { throw 'Keystore introuvable' }

$env:CORXP_VERSION = $Version
$env:CORXP_VERSION_CODE = "$VersionCode"
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$mobile = Join-Path $repoRoot 'mobile'
$dest = Join-Path $repoRoot "dist\CorXP-$Version.apk"

Push-Location $mobile
try {
    & npm install
    if ($LASTEXITCODE -ne 0) { throw 'npm install a échoué' }

    & npm run typecheck
    if ($LASTEXITCODE -ne 0) { throw 'TypeScript : erreurs' }
    & npm test
    if ($LASTEXITCODE -ne 0) { throw 'Tests échoués' }

    # --clean garantit une configuration native issue du code du dépôt,
    # notamment les widgets et le plugin de signature.
    & npx expo prebuild --clean --platform android --non-interactive
    if ($LASTEXITCODE -ne 0) { throw 'Expo prebuild a échoué' }

    Push-Location 'android'
    try {
        & .\gradlew.bat assembleRelease
        if ($LASTEXITCODE -ne 0) { throw 'Gradle assembleRelease a échoué' }
    }
    finally { Pop-Location }

    $apk = Join-Path $mobile 'android\app\build\outputs\apk\release\app-release.apk'
    if (-not (Test-Path $apk)) { throw "APK release introuvable : $apk" }
    New-Item -ItemType Directory -Force -Path (Split-Path $dest) | Out-Null
    Copy-Item $apk $dest -Force

    Write-Host "APK prêt : $dest"
    Write-Host 'Vérifier la signature et tester une mise à jour conservant les données avant publication.'
}
finally {
    Pop-Location
}
