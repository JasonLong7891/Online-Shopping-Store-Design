import { db, vendors, products, asc, eq } from "@/lib/db";
import { getScope } from "@/lib/session";
import { PageHead } from "@/components/page-head";
import { PurchaseForm } from "./purchase-form";

export const metadata = { title: "New purchase" };
export default async function NewPurchase({ searchParams }: { searchParams: Promise<{ vendor?: string }> }) {
  const sp = await searchParams;
  const { user, store } = await getScope(["owner", "manager"]);
  const [vs, ps] = await Promise.all([db.select().from(vendors).orderBy(asc(vendors.name)), db.select().from(products).where(eq(products.isActive, true)).orderBy(asc(products.name))]);
  return (
    <>
      <PageHead title="Receive goods" sub="Record what arrived from a vendor. Stock goes up at the chosen store right away." />
      <PurchaseForm vendors={vs.map((v) => ({ id: v.id, name: v.name, terms: v.defaultTerms }))} stores={user.stores.map((s) => ({ id: s.id, name: s.name }))} defaultStore={store?.id ?? user.stores[0].id} defaultVendor={Number(sp.vendor) || vs[0]?.id}
        products={ps.map((p) => ({ id: p.id, name: p.name, cost: p.costPrice, warrantyMonths: p.warrantyMonths, warrantyDetails: p.warrantyDetails }))} />
    </>
  );
}
