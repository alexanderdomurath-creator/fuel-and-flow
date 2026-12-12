# sync-snapshot.ps1
$ErrorActionPreference = "Stop"

# Zielpfad in deinem Google Drive Desktop-Ordner anpassen, falls dein Ordner anders heißt:
$DriveTargetDir = "G:\Meine Ablage\Projekte\ember"
if (-not (Test-Path $DriveTargetDir)) {
    New-Item -ItemType Directory -Path $DriveTargetDir -Force | Out-Null
}

$OutFile = Join-Path $DriveTargetDir "ember-snapshot.md"
$Timestamp = Get-Date -Format "yyyy-MM-ddTHH:mm:ssK"
$Branch = git rev-parse --abbrev-ref HEAD 2>$null
$Commit = git rev-parse --short HEAD 2>$null

$Header = @"
# Ember Repo Snapshot ($Timestamp)
- **Branch:** $Branch
- **Commit:** $Commit

"@

Set-Content -Path $OutFile -Value $Header -Encoding UTF8

# Alle relevanten Text-/Code-Dateien im Repo einsammeln (ohne .git / Backups / Medien)
$Files = Get-ChildItem -Path . -Recurse -File | Where-Object {
    $_.FullName -notmatch '\\\.git\\' -and
    $_.Extension -in @('.html', '.js', '.css', '.sql', '.md', '.json') -and
    $_.Name -notmatch 'backup|seed|package-lock'
} | Sort-Object FullName

foreach ($f in $Files) {
    $RelPath = $f.FullName.Substring((Get-Location).Path.Length + 1).Replace('\', '/')
    $Lang = switch ($f.Extension) {
        '.js'   { 'javascript' }
        '.html' { 'html' }
        '.css'  { 'css' }
        '.sql'  { 'sql' }
        '.json' { 'json' }
        default { 'markdown' }
    }

    Add-Content -Path $OutFile -Value "## File: $RelPath`n``````$Lang" -Encoding UTF8
    Get-Content -Path $f.FullName -Raw -Encoding UTF8 | Add-Content -Path $OutFile -NoNewline -Encoding UTF8
    Add-Content -Path $OutFile -Value "`n```````n" -Encoding UTF8
}

Write-Host "Ember-Snapshot aktualisiert: $OutFile ($($Files.Count) Dateien)" -ForegroundColor Green