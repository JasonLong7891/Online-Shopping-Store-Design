/**
 * Shows how many products the shop has in each category, and which categories are still below the target
 * (25 products in each category, 50 mobile phones).
 *
 *   pnpm db:counts
 */
import { printCategoryCounts } from "./category-counts";

printCategoryCounts().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
