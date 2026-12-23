# Downloads downloadyt into the user's folder and runs its installer. Run it again to update.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'

$target = Join-Path $env:USERPROFILE 'downloadyt'
$temp = Join-Path $env:TEMP "downloadyt-$PID"
if (Test-Path (Join-Path $target '.git')) { throw "$target es un repositorio de git. Usa instalar.bat." }

New-Item $temp -ItemType Directory -Force | Out-Null
try {
    Write-Host 'Descargando downloadyt...'
    $zip = Join-Path $temp 'downloadyt.zip'
    Invoke-WebRequest 'https://github.com/pedropablochavez/downloadyt/archive/refs/heads/main.zip' -OutFile $zip -UseBasicParsing
    Expand-Archive $zip $temp
    New-Item $target -ItemType Directory -Force | Out-Null
    Copy-Item (Join-Path $temp 'downloadyt-main\*') $target -Recurse -Force
} finally {
    Remove-Item $temp -Recurse -Force
}

powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $target 'host\install.ps1')
if ($LASTEXITCODE) { throw 'La instalacion no termino. Revisa el error de arriba y vuelve a intentarlo.' }
