# Creates deploy\laptop\.env with strong random secrets (Windows PowerShell). Will not overwrite an existing .env.
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
if (Test-Path .env) { Write-Host ".env already exists. Delete it first if you really want new secrets."; exit 1 }
function R([int]$n) { $b = New-Object byte[] $n; [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); ($b | ForEach-Object { $_.ToString("x2") }) -join "" }
$shop = Read-Host "Shop address (Enter for later, e.g. https://shop.yourstore.pk)"
$admin = Read-Host "Admin address (Enter for later, e.g. https://admin.yourstore.pk)"
if (-not $shop) { $shop = "http://localhost:3000" }
if (-not $admin) { $admin = "http://localhost:3001" }
$lines = @(
  "# Generated $(Get-Date). Keep this file private and keep a copy with your backups.",
  "POSTGRES_PASSWORD=$(R 24)", "AUTH_SECRET=$(R 32)", "CRON_SECRET=$(R 24)", "CAMERA_SIGNING_SECRET=$(R 24)",
  "CAMERA_PUBLISH_USER=storebox", "CAMERA_PUBLISH_PASS=$(R 16)",
  "# On Windows the database stays inside Docker (fast and reliable); backups go to the second drive.",
  "DB_DATA_DIR=",
  "PAYMENT_PROVIDER=mock", "FBR_MODE=mock", "FBR_API_URL=", "FBR_TOKEN=", "PAYFAST_MERCHANT_ID=", "PAYFAST_SECURED_KEY=", "PAYFAST_API_URL=",
  "CAMERA_RELAY_URL=", "SHOP_URL=$shop", "ADMIN_URL=$admin", "TZ=Asia/Karachi",
  "# Cloudflare Tunnel token (only for permanent links on your own domain)", "TUNNEL_TOKEN="
)
[System.IO.File]::WriteAllText("$PSScriptRoot\.env", (($lines -join "`n") + "`n"))
Write-Host "Created deploy\laptop\.env"
