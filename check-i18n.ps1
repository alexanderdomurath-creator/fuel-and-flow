$root = Get-Location
$files = Get-ChildItem -Path $root -Include *.html, *.js -File -Recurse |
    Where-Object {
        $_.Name -ne 'sw.js' -and
        $_.Name -ne 'check-i18n.ps1' -and
        $_.FullName -notmatch '\\(node_modules|\.git|\.claude|test|vendor|dist)\\'
    }

$deWords = @(
    'der','die','das','den','dem','des','ein','eine','einen','einem','einer',
    'und','oder','aber','nicht','noch','schon','ohne','mit','von','bei','fuer','für',
    'aus','nach','uber','über','unter','zwischen','wie','was','wer','wo','wann',
    'ist','sind','war','werden','wird','wurde','kann','muss','soll','will','darf',
    'keine','kein','keinen','keinem','keiner','alle','alles','mehr','weniger',
    'bitte','danke','fehler','erfolg','speichern','abbrechen','loeschen','löschen',
    'bearbeiten','erfassen','buchen','scannen','hochladen','schliessen','schließen',
    'zurueck','zurück','weiter','heute','gestern','morgen','aktuell','erwartet',
    'privat','auswaerts','auswärts','firma','favoriten','wareneingang','lager',
    'mahlzeit','mahlzeiten','rezept','rezepte','bon','beleg','einkaufswagen',
    'schritte','aktivzeit','ziel','vom','zum','zur','ins','im','am','an','auf'
)
$dePattern = '\b(' + ($deWords -join '|') + ')\b'
$umlautPattern = '[äöüÄÖÜß]'
$localePattern = '[''"]de-DE[''"]'

Write-Host "=== 1. Hartcodierte deutsche Texte & Locales (ausserhalb von i18n.js) ===" -ForegroundColor Cyan

$codeHits = 0
foreach ($file in $files) {
    if ($file.Name -eq 'i18n.js') { continue }

    $lines = @(Get-Content -Path $file.FullName -Encoding UTF8)
    for ($i = 0; $i -lt $lines.Count; $i++) {
        $line = $lines[$i]
        $trimmed = $line.Trim()

        if ($trimmed -match '^(//|/\*|\*|<!--)') { continue }
        $clean = $trimmed -replace '//.*$', '' -replace '<!--.*?-->', ''
        # Ignore defensive fallback literal inside getAppLocale() helper check
        $clean = $clean -replace "typeof\s+getAppLocale\s*===\s*'function'\s*\?\s*getAppLocale\(\)\s*:\s*'de-DE'", ''
        # Ignore defensive German fallback literal inside typeof t === 'function' ? t(...) : '...'
        $clean = $clean -replace 'typeof\s+t\s*===\s*''function''\s*\?\s*t\([^;]+?\)\s*:\s*(''(?:\\''|[^''])*''|`(?:\\`|[^`])*`)', ''
        # Ignore HTML tags that already have data-i18n / data-i18n-html / data-i18n-title / data-i18n-aria-label
        if ($file.Extension -eq '.html' -and $clean -match '\bdata-i18n(-html|-title|-aria-label|-placeholder)?=') { continue }

        $hasUmlaut = $clean -match $umlautPattern
        $hasLocale = $clean -match $localePattern
        $hasDeWord = $clean -match $dePattern

        if ($hasUmlaut -or $hasLocale -or $hasDeWord) {
            if ($clean -match 'console\.(log|warn|error)\(') { continue }

            $tag = @()
            if ($hasUmlaut) { $tag += 'UMLAUT' }
            if ($hasLocale) { $tag += 'LOCALE' }
            if ($hasDeWord) { $tag += 'DE-WORD' }

            $rel = $file.FullName.Replace("$root\", '')
            Write-Host ("[{0}] {1}:{2} -> {3}" -f ($tag -join ','), $rel, ($i + 1), $trimmed) -ForegroundColor Yellow
            $codeHits++
        }
    }
}

$codeColor = if ($codeHits -eq 0) { 'Green' } else { 'Red' }
Write-Host "`nGefundene Stellen im Code: $codeHits" -ForegroundColor $codeColor

Write-Host "`n=== 2. Denglisch / Mischstrings im EN-Teil von i18n.js ===" -ForegroundColor Cyan

$i18nFile = Get-ChildItem -Path $root -Filter 'i18n.js' -Recurse | Select-Object -First 1
$i18nPath = if ($i18nFile) { $i18nFile.FullName } else { '' }
$i18nHits = 0

if ($i18nPath -and (Test-Path $i18nPath)) {
    $lines = Get-Content -Path $i18nPath -Encoding UTF8
    $inEnBlock = $false
    $braceDepth = 0
    $enDeWords = $deWords | Where-Object { $_ -notin @('will', 'die', 'war', 'an', 'was') }
    $enDePattern = '\b(' + ($enDeWords -join '|') + ')\b'

    for ($i = 0; $i -lt $lines.Count; $i++) {
        $line = $lines[$i]
        if (-not $inEnBlock -and $line -match '^\s*[''"]?en[''"]?\s*:\s*\{') {
            $inEnBlock = $true
            $braceDepth = 1
            continue
        }
        if (-not $inEnBlock) { continue }

        $opens = ([regex]::Matches($line, '\{')).Count
        $closes = ([regex]::Matches($line, '\}')).Count
        $braceDepth += ($opens - $closes)
        if ($braceDepth -le 0) { $inEnBlock = $false; continue }

        if ($line -match '^\s*[''"]?([^''"]+)[''"]?\s*:\s*(.+)$') {
            $key = $Matches[1]
            $val = $Matches[2]
            if ($key -eq 'lang.switchedToDe') { continue }
            if ($val -match $umlautPattern -or $val -match $enDePattern) {
                Write-Host ("[EN-LEAK] i18n.js:{0} -> {1}" -f ($i + 1), $line.Trim()) -ForegroundColor Magenta
                $i18nHits++
            }
        }
    }
    $i18nColor = if ($i18nHits -eq 0) { 'Green' } else { 'Red' }
    Write-Host "`nGefundene EN-Leaks in i18n.js: $i18nHits" -ForegroundColor $i18nColor
} else {
    Write-Host "i18n.js nicht gefunden." -ForegroundColor DarkYellow
}
