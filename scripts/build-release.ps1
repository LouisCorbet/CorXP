param(
    [string]$Version,
    [int]$VersionCode = 0
)
$ErrorActionPreference = 'Stop'
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
. (Join-Path $PSScriptRoot 'release-version.ps1')
$release = Get-CorxpReleaseVersion -RepoRoot $repoRoot
if (-not $Version) { $Version = $release.Version }
if ($VersionCode -eq 0) { $VersionCode = $release.VersionCode }
if ($VersionCode -lt $release.VersionCode) { throw "VersionCode trop bas : minimum $($release.VersionCode)" }
Write-Host "Version : $Version (Android $VersionCode)"


if ($Version -notmatch '^\d+\.\d+\.\d+$') { throw 'Version attendue : x.y.z' }
if ($VersionCode -lt 1) { throw 'VersionCode doit être supérieur à 0' }

# Configuration locale persistante. Les secrets sont chiffrés par Windows DPAPI
# pour l'utilisateur Windows courant, sur cette machine.
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$signingFile = Join-Path $repoRoot '.corxp.signing.local.json'
$keys = @('CORXP_KEYSTORE_FILE', 'CORXP_KEYSTORE_PASSWORD', 'CORXP_KEY_ALIAS', 'CORXP_KEY_PASSWORD')
$config = @{}
if (Test-Path -LiteralPath $signingFile) {
    try {
        $saved = Get-Content -LiteralPath $signingFile -Raw | ConvertFrom-Json
        foreach ($key in $keys) {
            $value = $saved.$key
            if ($null -ne $value) { $config[$key] = [string]$value }
        }
    }
    catch { throw "Configuration de signature illisible : $signingFile. $($_.Exception.Message)" }
}

function Unprotect-SigningSecret([string]$cipherText) {
    $secure = ConvertTo-SecureString -String $cipherText -ErrorAction Stop
    $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
    try { return [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) }
    finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
}

$changed = $false
foreach ($key in $keys) {
    # Une variable explicite garde la priorité sur le fichier local.
    if ([Environment]::GetEnvironmentVariable($key)) { continue }
    if ($key -in @('CORXP_KEYSTORE_PASSWORD', 'CORXP_KEY_PASSWORD')) {
        if ($config.ContainsKey($key) -and $config[$key]) {
            try {
                [Environment]::SetEnvironmentVariable($key, (Unprotect-SigningSecret $config[$key]), 'Process')
                continue
            }
            catch {
                Write-Warning "Secret $key impossible à déchiffrer : nouvelle saisie nécessaire."
            }
        }
        $label = if ($key -eq 'CORXP_KEYSTORE_PASSWORD') { 'Mot de passe du keystore' } else { 'Mot de passe de la clé' }
        $secure = Read-Host $label -AsSecureString
        $config[$key] = ConvertFrom-SecureString -SecureString $secure
        [Environment]::SetEnvironmentVariable($key, (Unprotect-SigningSecret $config[$key]), 'Process')
        $changed = $true
    }
    else {
        $value = if ($config.ContainsKey($key)) { $config[$key] } else { '' }
        if (-not $value) {
            $label = if ($key -eq 'CORXP_KEYSTORE_FILE') { 'Chemin complet du fichier .jks' } else { 'Alias de la clé (ex: corxp)' }
            $value = Read-Host $label
            if (-not $value) { throw "Valeur obligatoire : $key" }
            $config[$key] = $value
            $changed = $true
        }
        [Environment]::SetEnvironmentVariable($key, $value, 'Process')
    }
}
if (-not (Test-Path -LiteralPath $env:CORXP_KEYSTORE_FILE -PathType Leaf)) {
    throw "Keystore introuvable : $env:CORXP_KEYSTORE_FILE. Vérifiez le chemin dans $signingFile."
}

if ($changed) {
    # N'enregistrer que les valeurs fournies et les secrets chiffrés.
    $config | ConvertTo-Json | Set-Content -LiteralPath $signingFile -Encoding UTF8
    Write-Host "Configuration de signature enregistrée : $signingFile"
}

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

