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

    # Les anciens fichiers Android générés avant l'ajout de la configuration
    # Expo peuvent encore sélectionner CMake 3.22.1 (Ninja trop ancien sous Windows).
    # Synchroniser une seule fois la configuration native ; les lancements suivants
    # utilisent directement expo run:android, sans régénération inutile.
    if ($IsWindows -or $env:OS -eq 'Windows_NT') {
        $gradleProperties = Join-Path $mobile 'android\gradle.properties'
        $cmakeConfigured = (Test-Path $gradleProperties) -and
            (Select-String -LiteralPath $gradleProperties -Pattern '^\\s*android\\.cmakeVersion\\s*=\\s*3\\.31\\.6\\s*
    if ($LASTEXITCODE -ne 0) { throw 'Compilation/installation Android échouée' }
}
finally {
    Pop-Location
}
 -Quiet)

        if (-not $cmakeConfigured) {
            Write-Host 'Synchronisation Android : CMake 3.31.6 pour les chemins longs Windows.'
            & npx expo prebuild --platform android
            if ($LASTEXITCODE -ne 0) { throw 'Configuration Android Expo échouée' }
        }
    }

    & npx expo run:android --device
    if ($LASTEXITCODE -ne 0) { throw 'Compilation/installation Android échouée' }
}
finally {
    Pop-Location
}
