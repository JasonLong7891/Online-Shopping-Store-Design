# Prints the current quick-test links (Option A). They change every time the tunnels restart.
Set-Location $PSScriptRoot
$re = 'https://[a-z0-9-]+\.trycloudflare\.com'
$s = (docker compose logs tunnel-shop 2>&1 | Select-String -Pattern $re -AllMatches | ForEach-Object { $_.Matches.Value } | Select-Object -Last 1)
$a = (docker compose logs tunnel-admin 2>&1 | Select-String -Pattern $re -AllMatches | ForEach-Object { $_.Matches.Value } | Select-Object -Last 1)
$o = (docker compose logs tunnel-solar 2>&1 | Select-String -Pattern $re -AllMatches | ForEach-Object { $_.Matches.Value } | Select-Object -Last 1)
Write-Host "Shop:  $s"; Write-Host "Admin: $a"; Write-Host "Solar: $o"
