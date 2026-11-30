$ErrorActionPreference = 'Stop'

$nodeInstallDir = Join-Path $env:LOCALAPPDATA 'Programs\nodejs'
$nodeExe = Join-Path $nodeInstallDir 'node.exe'

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  if (-not (Test-Path $nodeExe)) {
    $version = 'v22.14.0'
    $zipName = "node-$version-win-x64"
    $zipUrl = "https://nodejs.org/dist/$version/$zipName.zip"
    $tempZip = Join-Path $env:TEMP "$zipName.zip"
    $tempExtract = Join-Path $env:TEMP "node-extract-$version"

    Write-Host "Memuat turun Node.js LTS ($version) dari nodejs.org..."
    curl.exe -fL -o $tempZip $zipUrl

    Write-Host "Mengekstrak Node.js ke $nodeInstallDir..."
    if (Test-Path $tempExtract) { Remove-Item -Recurse -Force $tempExtract }
    Expand-Archive -Path $tempZip -DestinationPath $tempExtract -Force

    if (Test-Path $nodeInstallDir) { Remove-Item -Recurse -Force $nodeInstallDir }
    New-Item -ItemType Directory -Force -Path (Split-Path $nodeInstallDir) | Out-Null
    Move-Item -Path (Join-Path $tempExtract $zipName) -Destination $nodeInstallDir -Force

    Remove-Item -Force $tempZip -ErrorAction SilentlyContinue
    Remove-Item -Recurse -Force $tempExtract -ErrorAction SilentlyContinue
  }

  $userPath = [Environment]::GetEnvironmentVariable('Path', 'User')
  if (-not ($userPath -split ';' | Where-Object { $_ -eq $nodeInstallDir })) {
    [Environment]::SetEnvironmentVariable('Path', "$nodeInstallDir;$userPath", 'User')
    Write-Host "Laluan Node.js ditambah ke User PATH."
  }

  $env:Path = "$nodeInstallDir;$env:Path"
}

Write-Host "Versi Node.js: $(node -v)"
Write-Host "Versi npm: $(npm -v)"

Write-Host "Memasang pakej ShareCycle (npm install)..."
npm install

Write-Host "Menjalankan ujian automatik (npm test)..."
npm test

Write-Host "Persediaan selesai. Menjalankan pelayan ShareCycle (http://localhost:3000)..."
npm run dev
