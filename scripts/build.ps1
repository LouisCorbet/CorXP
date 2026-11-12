# Build de développement puis installation directe sur Android via ADB (USB ou Wi-Fi).
$ErrorActionPreference = 'Stop'
$mobile = Join-Path $PSScriptRoot '..\mobile'

Push-Location $mobile
try {
    if (-not (Get-Command adb -ErrorAction SilentlyContinue)) {
        throw 'ADB introuvable. Installer Android Platform-Tools et mettre adb dans le PATH.'
    }
    & adb devices
    if ($LASTEXITCODE -ne 0) { throw 'adb devices a échoué' }

    & npm install
    if ($LASTEXITCODE -ne 0) { throw 'npm install a échoué' }

    & npx expo run:android --device
    if ($LASTEXITCODE -ne 0) { throw 'Compilation/installation Android échouée' }
}
finally {
    Pop-Location
}
