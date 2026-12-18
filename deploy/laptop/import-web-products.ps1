# Pulls every product listed by the 10 shops in packages/db/src/web-sources.ts (TechMatched, RB Tech N Games,
# BuyersPK, Surmawala, Al-Fatah, Friends Home, Powerhouse Express, E-Lite, GFC Fans, Royal Fans) and adds the
# new ones to your store, with photos, prices and opening stock.
# It never deletes anything. Takes a few minutes (it waits between requests so it doesn't overload the shops).
#
#   .\import-web-products.ps1                       everything
#   .\import-web-products.ps1 --dry-run             only show what it would add
#   .\import-web-products.ps1 --source surmawala   one shop
#   .\import-web-products.ps1 --per-category 40     at most 40 new products per category
#   .\import-web-products.ps1 --update-prices       also refresh prices of products added by earlier imports
Set-Location $PSScriptRoot
docker compose run --rm migrate pnpm db:import-web @args
