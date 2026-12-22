$ErrorActionPreference = 'Stop'

$hostName = 'com.downloadyt.host'
$extensionId = 'cehmhemeffjijiehfpaanfnmlnnkhaad'
$hostFolder = Join-Path $PSScriptRoot 'host'
$packages = [ordered]@{
    'node'   = 'OpenJS.NodeJS.LTS'
    'ffmpeg' = 'Gyan.FFmpeg'
    'yt-dlp' = 'yt-dlp.yt-dlp'
}

function Find-Program($name) {
    (Get-Command $name -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1).Source
}

$folders = foreach ($name in $packages.Keys) {
    if (-not (Find-Program $name)) {
        winget install --exact --id $packages[$name] --source winget --accept-source-agreements --accept-package-agreements | Out-Host
        $env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' + [Environment]::GetEnvironmentVariable('Path', 'User')
    }
    $program = Find-Program $name
    if (-not $program) { throw "No se pudo instalar $name" }
    Split-Path $program
}

$launcher = Join-Path $hostFolder 'host.cmd'
@"
@echo off
set "PATH=$($folders -join ';');%PATH%"
node "%~dp0host.js"
"@ | Out-File $launcher -Encoding oem

$manifest = Join-Path $hostFolder "$hostName.json"
$json = @{
    name            = $hostName
    description     = 'downloadyt'
    path            = $launcher
    type            = 'stdio'
    allowed_origins = @("chrome-extension://$extensionId/")
} | ConvertTo-Json
[IO.File]::WriteAllText($manifest, $json)

foreach ($browser in 'Google\Chrome', 'Microsoft\Edge', 'BraveSoftware\Brave-Browser', 'Chromium') {
    $key = "HKCU:\Software\$browser\NativeMessagingHosts\$hostName"
    New-Item $key -Force | Out-Null
    Set-Item $key $manifest
}

Write-Host "Listo. Carga la carpeta 'extension' desde chrome://extensions."
