param(
  [int]$Port = 4190,
  [switch]$Lan
)

$ErrorActionPreference = "Stop"

$HostAddress = if ($Lan) { "0.0.0.0" } else { "127.0.0.1" }
$LocalUrl = "http://127.0.0.1:$Port/index.html"
$ServerScript = Join-Path $PSScriptRoot "static-server.mjs"

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Host "Node.js was not found. Please install Node.js, then run this script again." -ForegroundColor Red
  exit 1
}

Write-Host ""
Write-Host "Starting Pomodoro preview server..." -ForegroundColor Green
Write-Host "Local preview:  $LocalUrl"

if ($Lan) {
  $LanAddress = Get-NetIPAddress -AddressFamily IPv4 |
    Where-Object {
      $_.IPAddress -notlike "127.*" -and
      $_.IPAddress -notlike "169.254.*" -and
      $_.PrefixOrigin -ne "WellKnown"
    } |
    Select-Object -First 1 -ExpandProperty IPAddress

  if ($LanAddress) {
    Write-Host "Mobile preview: http://$LanAddress`:$Port/index.html"
    Write-Host "Make sure your phone and computer are on the same Wi-Fi."
  } else {
    Write-Host "Mobile preview: use your computer LAN IP with port $Port."
  }
}

Write-Host ""
Write-Host "Press Ctrl+C to stop the server."
Write-Host ""

node $ServerScript $Port $HostAddress
