# Tai Node.js LTS (ban zip, khong can quyen admin) tu nodejs.org vao %LOCALAPPDATA%\KOTES\node,
# doi chieu SHA256 voi SHASUMS256.txt roi moi giai nen. Phat-hanh.bat goi file nay khi may chua co Node 22+.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12
$base = Join-Path $env:LOCALAPPDATA 'KOTES'
$dest = Join-Path $base 'node'
$arch = if ($env:PROCESSOR_ARCHITECTURE -eq 'ARM64' -or $env:PROCESSOR_ARCHITEW6432 -eq 'ARM64') { 'arm64' } else { 'x64' }
$work = Join-Path $base ('tai-' + [guid]::NewGuid().ToString('N'))
try {
  New-Item -ItemType Directory -Force $work | Out-Null
  $list = Invoke-RestMethod 'https://nodejs.org/dist/index.json' -UseBasicParsing
  $ver = ($list | Where-Object { $_.lts -and $_.files -contains "win-$arch-zip" } | Select-Object -First 1).version
  if ($ver -notmatch '^v\d+\.\d+\.\d+$') { throw 'Khong doc duoc danh sach ban Node.js' }
  $name = "node-$ver-win-$arch"
  $zip = Join-Path $work "$name.zip"
  Write-Host "       Dang tai Node.js $ver..."
  Invoke-WebRequest "https://nodejs.org/dist/$ver/$name.zip" -OutFile $zip -UseBasicParsing
  $sums = Join-Path $work 'sums.txt'
  Invoke-WebRequest "https://nodejs.org/dist/$ver/SHASUMS256.txt" -OutFile $sums -UseBasicParsing
  $line = Get-Content $sums | Where-Object { $_ -match "^([0-9a-f]{64})\s+$([regex]::Escape("$name.zip"))$" } | Select-Object -First 1
  if (-not $line) { throw 'Khong thay ma SHA256 cua file' }
  $want = $line.Substring(0, 64)
  # Goi thang .NET: Get-FileHash, Expand-Archive co the khong nap duoc khi may cai them PowerShell 7.
  $sha = [Security.Cryptography.SHA256]::Create()
  $stream = [IO.File]::OpenRead($zip)
  try { $got = [BitConverter]::ToString($sha.ComputeHash($stream)).Replace('-', '').ToLower() } finally { $stream.Dispose() }
  if ($got -ne $want) { throw 'File tai ve sai ma SHA256, da bo' }
  Write-Host '       Ma SHA256 dung'
  Add-Type -AssemblyName System.IO.Compression.FileSystem
  [IO.Compression.ZipFile]::ExtractToDirectory($zip, $work)
  if (Test-Path $dest) { Remove-Item $dest -Recurse -Force }
  Move-Item (Join-Path $work $name) $dest
} catch {
  Write-Host "       $($_.Exception.Message)"
  exit 1
} finally {
  Remove-Item $work -Recurse -Force -ErrorAction SilentlyContinue
}
