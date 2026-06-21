param(
  [int]$Port = 4190,
  [switch]$Lan
)

$ErrorActionPreference = "Stop"

$HostAddress = if ($Lan) { "0.0.0.0" } else { "127.0.0.1" }
$LocalUrl = "http://127.0.0.1:$Port/index.html"
$ComputerNameUrl = "http://$env:COMPUTERNAME`:$Port/index.html"
$ServerScript = Join-Path $PSScriptRoot "static-server.mjs"
$PowerShellServerScript = Join-Path $PSScriptRoot "static-server.ps1"

Write-Host ""
Write-Host "Starting Pomodoro preview server..." -ForegroundColor Green
Write-Host "Local preview:  $LocalUrl"

if ($Lan) {
  $LanAddress = $null

  try {
    $LanAddress = Get-NetIPAddress -AddressFamily IPv4 |
      Where-Object {
        $_.IPAddress -notlike "127.*" -and
        $_.IPAddress -notlike "169.254.*" -and
        $_.PrefixOrigin -ne "WellKnown"
      } |
      Select-Object -First 1 -ExpandProperty IPAddress
  } catch {
    $LanAddress = $null
  }

  if (-not $LanAddress) {
    $LanAddress = (ipconfig |
      Select-String -Pattern "IPv4.*?:\s*([0-9]+\.[0-9]+\.[0-9]+\.[0-9]+)" |
      ForEach-Object { $_.Matches[0].Groups[1].Value } |
      Where-Object { $_ -notlike "127.*" -and $_ -notlike "169.254.*" } |
      Select-Object -First 1)
  }

  if ($LanAddress) {
    Write-Host "Mobile preview: http://$LanAddress`:$Port/index.html"
    Write-Host "Stable LAN name: $ComputerNameUrl"
    Write-Host "Make sure your phone and computer are on the same Wi-Fi."
  } else {
    Write-Host "Mobile preview: use your computer LAN IP with port $Port."
    Write-Host "Stable LAN name: $ComputerNameUrl"
  }
}

Write-Host ""
Write-Host "Press Ctrl+C to stop the server."
Write-Host ""

if (Get-Command node -ErrorAction SilentlyContinue) {
  node $ServerScript $Port $HostAddress
} else {
  Write-Host "Node.js was not found. Using PowerShell fallback server." -ForegroundColor Yellow
  powershell -NoProfile -ExecutionPolicy Bypass -File $PowerShellServerScript $Port $HostAddress
}
