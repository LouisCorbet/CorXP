function Get-CorxpReleaseVersion {
    param([string]$RepoRoot, [int]$PreviousVersionCode = 0, [string]$PreviousVersion)
    $package = Get-Content -LiteralPath (Join-Path $RepoRoot 'mobile/package.json') -Raw | ConvertFrom-Json
    $version = [string]$package.version
    $minimum = [int]$package.corxp.androidVersionCode
    if ($version -notmatch '^\d+\.\d+\.\d+$') { throw 'Version invalide dans mobile/package.json' }
    if ($minimum -lt 1) { throw 'Code Android invalide dans mobile/package.json' }
    if ($PreviousVersion) {
        if ($PreviousVersion -notmatch '^\d+\.\d+\.\d+
    if (Get-Command git -ErrorAction SilentlyContinue) {
        $rawCount = & git -C $RepoRoot rev-list --count HEAD 2>$null
        if ($LASTEXITCODE -eq 0 -and "$rawCount" -match '^\d+$') { $commitCount = [int]$rawCount }
    }
    # Le numéro visible peut être 0.1.30 même après 0.1.229 : Android compare ce code interne.
    $code = [Math]::Max([Math]::Max($minimum, $commitCount), $PreviousVersionCode + 1)
    return @{ Version = $version; VersionCode = $code }
}
) { throw 'Version publiee invalide' }
        $published = [version]$PreviousVersion
        if ([version]$version -le $published) {
            $version = '{0}.{1}.{2}' -f $published.Major, $published.Minor, ($published.Build + 1)
        }
    }
    $commitCount = 0
    if (Get-Command git -ErrorAction SilentlyContinue) {
        $rawCount = & git -C $RepoRoot rev-list --count HEAD 2>$null
        if ($LASTEXITCODE -eq 0 -and "$rawCount" -match '^\d+$') { $commitCount = [int]$rawCount }
    }
    # Le numéro visible peut être 0.1.30 même après 0.1.229 : Android compare ce code interne.
    $code = [Math]::Max([Math]::Max($minimum, $commitCount), $PreviousVersionCode + 1)
    return @{ Version = $version; VersionCode = $code }
}
