# Uses only what Constrained Language Mode allows: no .NET method calls.
$ErrorActionPreference = 'Stop'

$hostName = 'com.downloadyt.host'
$extensionId = 'cehmhemeffjijiehfpaanfnmlnnkhaad'
$hostFolder = $PSScriptRoot
$extensionFolder = Split-Path $hostFolder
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
        if (-not (Find-Program 'winget')) {
            throw 'Falta winget. Instala "Instalador de aplicacion" desde Microsoft Store y vuelve a intentarlo.'
        }
        Write-Host "Instalando $name..."
        winget install --exact --id $packages[$name] --source winget --accept-source-agreements --accept-package-agreements | Out-Host
        $env:Path = (Get-ItemProperty 'HKLM:\SYSTEM\CurrentControlSet\Control\Session Manager\Environment').Path + ';' + (Get-ItemProperty 'HKCU:\Environment').Path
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
@{
    name            = $hostName
    description     = 'downloadyt'
    path            = 'host.cmd'
    type            = 'stdio'
    allowed_origins = @("chrome-extension://$extensionId/")
} | ConvertTo-Json | Out-File $manifest -Encoding ascii

foreach ($browser in 'Google\Chrome', 'Microsoft\Edge', 'BraveSoftware\Brave-Browser', 'Chromium') {
    $key = "HKCU:\Software\$browser\NativeMessagingHosts\$hostName"
    New-Item $key -Force | Out-Null
    Set-Item $key $manifest
}

Write-Host ''
Write-Host 'Listo. Ultimo paso, si aun no cargaste la extension:'
Write-Host '  1. Abre chrome://extensions y activa el Modo de desarrollador.'
Write-Host '  2. Arrastra a esa pagina la carpeta que acaba de quedar seleccionada:'
Write-Host "     $extensionFolder"
explorer.exe "/select,`"$extensionFolder`""
exit 0
