# Nightly database backup to the BACKUP drive (Windows). Keeps the last 30 days.
# Usage: powershell -ExecutionPolicy Bypass -File backup.ps1 -Dest E:\
param([string]$Dest = "E:\")
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
if (-not (Test-Path $Dest)) { Write-Host "Backup drive $Dest not found"; exit 1 }
$dir = Join-Path $Dest "yourstore"; New-Item -ItemType Directory -Force -Path $dir | Out-Null
$stamp = Get-Date -Format "yyyy-MM-dd_HHmm"
$file = Join-Path $dir "store_$stamp.dump"
# Write the dump inside the container, then copy it out (avoids PowerShell changing binary output)
docker compose exec -T db sh -c "pg_dump -U store -d store -Fc -f /tmp/backup.dump"
docker compose cp db:/tmp/backup.dump "$file"
docker compose exec -T db rm -f /tmp/backup.dump
if ((Get-Item $file).Length -lt 1000) { Write-Host "Backup looks empty, please check"; exit 1 }
Copy-Item .env (Join-Path $dir "env_$stamp.txt")
Get-ChildItem $dir -File | Where-Object { $_.LastWriteTime -lt (Get-Date).AddDays(-30) } | Remove-Item
Write-Host "$(Get-Date) backup ok: $file"
