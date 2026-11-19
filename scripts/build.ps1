# Build de développement puis installation directe sur Android via ADB (USB ou Wi-Fi).
$ErrorActionPreference = 'Stop'
$mobile = Join-Path $PSScriptRoot '..\mobile'
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
. (Join-Path $PSScriptRoot 'release-version.ps1')
$release = Get-CorxpReleaseVersion -RepoRoot $repoRoot
$env:CORXP_VERSION = $release.Version
$env:CORXP_VERSION_CODE = "$($release.VersionCode)"


Push-Location $mobile
try {
    if (-not (Get-Command adb -ErrorAction SilentlyContinue)) {
        throw 'ADB introuvable. Installer Android Platform-Tools et mettre adb dans le PATH.'
    }
    & adb devices
    if ($LASTEXITCODE -ne 0) { throw 'adb devices a échoué' }

    & npm install
    if ($LASTEXITCODE -ne 0) { throw 'npm install a échoué' }

    # Synchroniser les plugins natifs Expo (notifications, navigation, widgets)
    # sans effacer les réglages ni les données de l'application.
    & npx expo prebuild --platform android
    if ($LASTEXITCODE -ne 0) { throw 'Synchronisation Android Expo échouée' }

    # Sur Windows, appliquer la configuration Expo CMake 3.31.6 une seule fois
    # même si le dossier android existe déjà avec l'ancien CMake.
    if ($env:OS -eq 'Windows_NT') {
        $gradleProperties = Join-Path $mobile 'android\gradle.properties'
        $configured = $false
        if (Test-Path $gradleProperties) {
            $configured = [bool](Get-Content $gradleProperties | Where-Object {
                $_.Trim() -eq 'android.cmakeVersion=3.31.6'
            })
        }
        if (-not $configured) {
            Write-Host 'Synchronisation Expo Android (CMake 3.31.6 pour Windows).'
            & npx expo prebuild --platform android
            if ($LASTEXITCODE -ne 0) { throw 'Configuration Android Expo échouée' }
            # Supprimer les caches natifs générés avec Ninja 1.10 avant de recompiler.
            foreach ($folder in @('android\app\.cxx', 'android\app\build')) {
                if (Test-Path $folder) {
                    Remove-Item -LiteralPath $folder -Recurse -Force
                }
            }
        }
    }

    & npx expo run:android --device
    if ($LASTEXITCODE -ne 0) { throw 'Compilation/installation Android échouée' }
}
finally {
    Pop-Location
}

