param(
    [Parameter(Mandatory=$true)][string]$SshTarget,
    [Parameter(Mandatory=$true)][string]$RemoteDir,
    [int]$SshPort = 0
)
$ErrorActionPreference = 'Stop'
if ($SshTarget -notmatch '^[a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+$') { throw 'SSH attendu : utilisateur@serveur' }
if ($RemoteDir -notmatch '^/[a-zA-Z0-9._/-]+
foreach ($bin in @('git','ssh','scp')) {
    if (-not (Get-Command $bin -ErrorAction SilentlyContinue)) { throw "Outil manquant : $bin" }
}
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Push-Location $root
try {
    $changes = & git status --porcelain
    if ($LASTEXITCODE -ne 0 -or $changes) { throw 'Le depot Git doit etre propre avant publication' }
    $branch = & git branch --show-current
    if ($branch -ne 'main') { throw 'La publication exige la branche main' }
    $sha = (& git rev-parse HEAD).Trim()
    if ($LASTEXITCODE -ne 0) { throw 'HEAD Git introuvable' }
    $remoteManifest = "$RemoteDir/updates/latest.json"
    $raw = & ssh -p $SshPort $SshTarget "if test -f '$remoteManifest'; then cat '$remoteManifest'; fi"
    if ($LASTEXITCODE -ne 0) { throw 'Lecture du manifeste distant impossible' }
    $previous = $null
    if ($raw) {
        try { $previous = ($raw -join [Environment]::NewLine) | ConvertFrom-Json }
        catch { throw 'Manifeste JSON distant invalide' }
    }
    $previousSha = ''
    if ($previous) {
        if ([string]$previous.version -notmatch '^\d+\.\d+\.\d+$') { throw 'Version distante invalide' }
        if ([int]$previous.versionCode -lt 1) { throw 'versionCode distant invalide' }
        if ($previous.PSObject.Properties.Name -contains 'sourceCommit') {
            $previousSha = [string]$previous.sourceCommit
        }
    }
    if ($previousSha) {
        if ($previousSha -notmatch '^[a-f0-9]{40}$') { throw 'sourceCommit invalide dans le manifeste' }
        & git merge-base --is-ancestor $previousSha $sha
        if ($LASTEXITCODE -ne 0) { throw 'Le code publie diverge de la branche main actuelle' }
        if ($sha -eq $previousSha) { throw 'Aucun nouveau commit depuis la publication precedente' }
        $subjects = @(& git log --no-merges --format='%s' "$previousSha..$sha")
    } else {
        $subjects = @(& git log --no-merges -n 30 --format='%s' $sha)
    }
    if ($LASTEXITCODE -ne 0) { throw 'Historique Git inaccessible' }
    $subjects = @($subjects | Where-Object { -not [string]::IsNullOrWhiteSpace($_) })
    if (-not $subjects.Count) { $subjects = @('Mise a jour technique') }

    if (-not $previous) {
        $version = '0.1.0'
        $code = 1
    } else {
        $v = [version][string]$previous.version
        $major = $v.Major; $minor = $v.Minor; $patch = $v.Build
        $breaking = @($subjects | Where-Object { $_ -match '^[a-zA-Z]+(\([^)]+\))?!:' }).Count -gt 0
        $feature = @($subjects | Where-Object { $_ -match '^feat(\([^)]+\))?:' }).Count -gt 0
        if ($breaking) { $major++; $minor = 0; $patch = 0 }
        elseif ($feature) { $minor++; $patch = 0 }
        else { $patch++ }
        $version = "$major.$minor.$patch"
        $code = [int]$previous.versionCode + 1
    }
    $sections = [ordered]@{
        'Fonctionnalites' = [System.Collections.Generic.List[string]]::new()
        'Correctifs' = [System.Collections.Generic.List[string]]::new()
        'Autres' = [System.Collections.Generic.List[string]]::new()
    }
    foreach ($subject in $subjects) {
        if ($subject -match '^feat(\([^)]+\))?!?:\s*(.*)$') { $sections.Fonctionnalites.Add($Matches[2]) }
        elseif ($subject -match '^fix(\([^)]+\))?!?:\s*(.*)$') { $sections.Correctifs.Add($Matches[2]) }
        else { $sections.Autres.Add([string]$subject) }
    }
    $lines = [System.Collections.Generic.List[string]]::new()
    foreach ($section in $sections.Keys) {
        if ($sections[$section].Count) {
            $lines.Add("$section :")
            foreach ($entry in $sections[$section]) { $lines.Add("- $entry") }
        }
    }
    $changelog = $lines -join [Environment]::NewLine
    Write-Host "Publication $version (Android code $code)"
    Write-Host $changelog
    # Compilation release independante : aucune reutilisation du build de test.
    & (Join-Path $PSScriptRoot 'build-release.ps1') -Version $version -VersionCode $code
    if (-not $?) { throw 'Compilation release echouee' }
    $apkName = "CorXP-$version.apk"
    $apk = Join-Path $root "dist\$apkName"
    if (-not (Test-Path $apk)) { throw 'APK release introuvable' }
    $hash = (Get-FileHash -Algorithm SHA256 $apk).Hash.ToLowerInvariant()
    $manifest = [ordered]@{
        version = $version
        versionCode = $code
        sourceCommit = $sha
        url = "https://app.louiscorbet.fr/releases/$apkName"
        sha256 = $hash
        changelog = $changelog
    }
    $temp = Join-Path ([IO.Path]::GetTempPath()) ("corxp-" + [guid]::NewGuid().ToString('N') + '.json')
    try {
        $manifest | ConvertTo-Json -Depth 5 | Set-Content -Encoding utf8 $temp
        & ssh -p $SshPort $SshTarget "mkdir -p '$RemoteDir/releases' '$RemoteDir/updates' && test ! -e '$RemoteDir/releases/$apkName'"
        if ($LASTEXITCODE -ne 0) { throw 'APK deja publie ou repertoire distant inaccessible' }
        & scp -P $SshPort $apk "$($SshTarget):$RemoteDir/releases/.$apkName.tmp"
        if ($LASTEXITCODE -ne 0) { throw 'Transfert APK echoue' }
        & ssh -p $SshPort $SshTarget "mv '$RemoteDir/releases/.$apkName.tmp' '$RemoteDir/releases/$apkName'"
        if ($LASTEXITCODE -ne 0) { throw 'Activation APK echouee' }
        & scp -P $SshPort $temp "$($SshTarget):$RemoteDir/updates/.latest.json.tmp"
        if ($LASTEXITCODE -ne 0) { throw 'Transfert manifeste echoue' }
        & ssh -p $SshPort $SshTarget "mv '$RemoteDir/updates/.latest.json.tmp' '$RemoteDir/updates/latest.json'"
        if ($LASTEXITCODE -ne 0) { throw 'Activation manifeste echouee' }
        Write-Host "Publication disponible : https://app.louiscorbet.fr"
    } finally { Remove-Item $temp -ErrorAction SilentlyContinue }
} finally { Pop-Location }
 -or $RemoteDir.Contains('..')) { throw 'Chemin distant Linux absolu invalide' }
if ($SshPort -eq 0) {
    $portInput = Read-Host 'Port SSH (1-65535)'
    $parsedPort = 0
    if (-not [int]::TryParse($portInput, [ref]$parsedPort)) { throw 'Port SSH invalide : un nombre est attendu' }
    $SshPort = $parsedPort
}
if ($SshPort -lt 1 -or $SshPort -gt 65535) { throw 'Port SSH invalide : attendu entre 1 et 65535' }
Write-Host "Connexion SSH a $SshTarget sur le port $SshPort"
foreach ($bin in @('git','ssh','scp')) {
    if (-not (Get-Command $bin -ErrorAction SilentlyContinue)) { throw "Outil manquant : $bin" }
}
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Push-Location $root
try {
    $changes = & git status --porcelain
    if ($LASTEXITCODE -ne 0 -or $changes) { throw 'Le depot Git doit etre propre avant publication' }
    $branch = & git branch --show-current
    if ($branch -ne 'main') { throw 'La publication exige la branche main' }
    $sha = (& git rev-parse HEAD).Trim()
    if ($LASTEXITCODE -ne 0) { throw 'HEAD Git introuvable' }
    $remoteManifest = "$RemoteDir/updates/latest.json"
    $raw = & ssh -p $SshPort $SshTarget "if test -f '$remoteManifest'; then cat '$remoteManifest'; fi"
    if ($LASTEXITCODE -ne 0) { throw 'Lecture du manifeste distant impossible' }
    $previous = $null
    if ($raw) {
        try { $previous = ($raw -join [Environment]::NewLine) | ConvertFrom-Json }
        catch { throw 'Manifeste JSON distant invalide' }
    }
    $previousSha = ''
    if ($previous) {
        if ([string]$previous.version -notmatch '^\d+\.\d+\.\d+$') { throw 'Version distante invalide' }
        if ([int]$previous.versionCode -lt 1) { throw 'versionCode distant invalide' }
        if ($previous.PSObject.Properties.Name -contains 'sourceCommit') {
            $previousSha = [string]$previous.sourceCommit
        }
    }
    if ($previousSha) {
        if ($previousSha -notmatch '^[a-f0-9]{40}$') { throw 'sourceCommit invalide dans le manifeste' }
        & git merge-base --is-ancestor $previousSha $sha
        if ($LASTEXITCODE -ne 0) { throw 'Le code publie diverge de la branche main actuelle' }
        if ($sha -eq $previousSha) { throw 'Aucun nouveau commit depuis la publication precedente' }
        $subjects = @(& git log --no-merges --format='%s' "$previousSha..$sha")
    } else {
        $subjects = @(& git log --no-merges -n 30 --format='%s' $sha)
    }
    if ($LASTEXITCODE -ne 0) { throw 'Historique Git inaccessible' }
    $subjects = @($subjects | Where-Object { -not [string]::IsNullOrWhiteSpace($_) })
    if (-not $subjects.Count) { $subjects = @('Mise a jour technique') }

    if (-not $previous) {
        $version = '0.1.0'
        $code = 1
    } else {
        $v = [version][string]$previous.version
        $major = $v.Major; $minor = $v.Minor; $patch = $v.Build
        $breaking = @($subjects | Where-Object { $_ -match '^[a-zA-Z]+(\([^)]+\))?!:' }).Count -gt 0
        $feature = @($subjects | Where-Object { $_ -match '^feat(\([^)]+\))?:' }).Count -gt 0
        if ($breaking) { $major++; $minor = 0; $patch = 0 }
        elseif ($feature) { $minor++; $patch = 0 }
        else { $patch++ }
        $version = "$major.$minor.$patch"
        $code = [int]$previous.versionCode + 1
    }
    $sections = [ordered]@{
        'Fonctionnalites' = [System.Collections.Generic.List[string]]::new()
        'Correctifs' = [System.Collections.Generic.List[string]]::new()
        'Autres' = [System.Collections.Generic.List[string]]::new()
    }
    foreach ($subject in $subjects) {
        if ($subject -match '^feat(\([^)]+\))?!?:\s*(.*)$') { $sections.Fonctionnalites.Add($Matches[2]) }
        elseif ($subject -match '^fix(\([^)]+\))?!?:\s*(.*)$') { $sections.Correctifs.Add($Matches[2]) }
        else { $sections.Autres.Add([string]$subject) }
    }
    $lines = [System.Collections.Generic.List[string]]::new()
    foreach ($section in $sections.Keys) {
        if ($sections[$section].Count) {
            $lines.Add("$section :")
            foreach ($entry in $sections[$section]) { $lines.Add("- $entry") }
        }
    }
    $changelog = $lines -join [Environment]::NewLine
    Write-Host "Publication $version (Android code $code)"
    Write-Host $changelog
    # Compilation release independante : aucune reutilisation du build de test.
    & (Join-Path $PSScriptRoot 'build-release.ps1') -Version $version -VersionCode $code
    if (-not $?) { throw 'Compilation release echouee' }
    $apkName = "CorXP-$version.apk"
    $apk = Join-Path $root "dist\$apkName"
    if (-not (Test-Path $apk)) { throw 'APK release introuvable' }
    $hash = (Get-FileHash -Algorithm SHA256 $apk).Hash.ToLowerInvariant()
    $manifest = [ordered]@{
        version = $version
        versionCode = $code
        sourceCommit = $sha
        url = "https://app.louiscorbet.fr/releases/$apkName"
        sha256 = $hash
        changelog = $changelog
    }
    $temp = Join-Path ([IO.Path]::GetTempPath()) ("corxp-" + [guid]::NewGuid().ToString('N') + '.json')
    try {
        $manifest | ConvertTo-Json -Depth 5 | Set-Content -Encoding utf8 $temp
        & ssh -p $SshPort $SshTarget "mkdir -p '$RemoteDir/releases' '$RemoteDir/updates' && test ! -e '$RemoteDir/releases/$apkName'"
        if ($LASTEXITCODE -ne 0) { throw 'APK deja publie ou repertoire distant inaccessible' }
        & scp -P $SshPort $apk "$($SshTarget):$RemoteDir/releases/.$apkName.tmp"
        if ($LASTEXITCODE -ne 0) { throw 'Transfert APK echoue' }
        & ssh -p $SshPort $SshTarget "mv '$RemoteDir/releases/.$apkName.tmp' '$RemoteDir/releases/$apkName'"
        if ($LASTEXITCODE -ne 0) { throw 'Activation APK echouee' }
        & scp -P $SshPort $temp "$($SshTarget):$RemoteDir/updates/.latest.json.tmp"
        if ($LASTEXITCODE -ne 0) { throw 'Transfert manifeste echoue' }
        & ssh -p $SshPort $SshTarget "mv '$RemoteDir/updates/.latest.json.tmp' '$RemoteDir/updates/latest.json'"
        if ($LASTEXITCODE -ne 0) { throw 'Activation manifeste echouee' }
        Write-Host "Publication disponible : https://app.louiscorbet.fr"
    } finally { Remove-Item $temp -ErrorAction SilentlyContinue }
} finally { Pop-Location }
