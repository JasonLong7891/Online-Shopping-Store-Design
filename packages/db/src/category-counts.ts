/**
 * How many products each category has, against the target (25 products in each category, 50 mobile phones).
 * Only active products count: the same ones customers see. Run it with `pnpm db:counts`.
 */
import { sql } from "drizzle-orm";
import { db } from "./client";

export const TARGET = 25;
export const TARGETS: Record<string, number> = { "mobile-phones": 50 };

interface Row { slug: string; name: string; parent: string | null; own: number; sort: number }

/** Prints the table. Also used by the web importer after it adds products. */
export async function printCategoryCounts() {
  const rows = (await db.execute(sql`
    select c.slug, c.name, p.slug as parent, c.sort as sort,
           (select count(*) from products x where x.category_id = c.id and x.is_active)::int as own
    from categories c left join categories p on p.id = c.parent_id
    order by coalesce(p.sort, c.sort), c.parent_id nulls first, c.sort`)) as unknown as Row[];

  const children = (slug: string) => rows.filter((r) => r.parent === slug);
  const total = (r: Row): number => r.own + children(r.slug).reduce((n, c) => n + total(c), 0);
  const short: string[] = [];

  console.log(`\n  ${"Category".padEnd(26)}${"Products".padStart(9)}   Target`);
  console.log(`  ${"-".repeat(26)}${"-".repeat(9)}   ------`);
  for (const r of rows.filter((x) => !x.parent)) {
    const kids = children(r.slug);
    const n = total(r);
    if (kids.length) {
      console.log(`  ${r.name.padEnd(26)}${String(n).padStart(9)}`);
      for (const k of kids) line(`    ${k.name}`, k.slug, total(k));
    } else line(`  ${r.name}`, r.slug, n);
  }
  const all = rows.filter((x) => !x.parent).reduce((n, r) => n + total(r), 0);
  console.log(`  ${"-".repeat(26)}${"-".repeat(9)}`);
  console.log(`  ${"All products".padEnd(26)}${String(all).padStart(9)}\n`);
  console.log(short.length ? `Below target: ${short.join(", ")}.` : "Every category has reached its target.");

  function line(label: string, slug: string, n: number) {
    const target = TARGETS[slug] ?? TARGET;
    const ok = n >= target;
    if (!ok) short.push(`${label.trim()} (${n} of ${target})`);
    console.log(`${label.padEnd(28)}${String(n).padStart(9)}   ${ok ? "ok" : `needs ${target - n} more`}`);
  }
}

