# Restores a backup made by backup.ps1. Replaces ALL current data.
# Usage: powershell -ExecutionPolicy Bypass -File restore.ps1 -File E:\yourstore\store_2026-12-16_0230.dump
param([Parameter(Mandatory = $true)][string]$File)
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot
if (-not (Test-Path $File)) { Write-Host "File not found"; exit 1 }
$ok = Read-Host "This REPLACES all current data with $File. Type YES to continue"
if ($ok -ne "YES") { Write-Host "Cancelled."; exit 1 }
docker compose stop shop admin scheduler
docker compose cp "$File" db:/tmp/restore.dump
docker compose exec -T db pg_restore -U store -d store --clean --if-exists --no-owner /tmp/restore.dump
docker compose exec -T db rm -f /tmp/restore.dump
docker compose start shop admin scheduler
Write-Host "Restored from $File"
