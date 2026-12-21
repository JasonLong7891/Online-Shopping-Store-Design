# Shows how many products your shop has in each category, and which categories are still below the
# target (25 in every category, 50 mobile phones). Run it before and after import-web-products.ps1.
Set-Location $PSScriptRoot
docker compose run --rm migrate pnpm db:counts
