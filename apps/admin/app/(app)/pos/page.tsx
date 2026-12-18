import { q } from "@/lib/db";
import { getScope } from "@/lib/session";
import { PageHead } from "@/components/page-head";
import { Pos } from "./pos";
import { StorePicker } from "@/components/store-picker";

export const metadata = { title: "Point of sale" };
export const dynamic = "force-dynamic";

export default async function PosPage() {
  const { user, store } = await getScope();
  if (!store) return (<><PageHead title="Point of sale" sub="Choose a store in the switcher above to start selling." /><div className="card space-y-4 p-10 text-center"><p className="text-mut">The till sells from one store's stock. Which store are you selling from?</p><StorePicker stores={user.stores.map((s) => ({ id: s.id, name: s.name }))} /></div></>);
  const [products, cats] = await Promise.all([q.listProducts({ storeId: store.id, limit: 10000 }), q.listCategories()]);
  // Chips show top-level categories; a subcategory (Processors) is grouped under its parent (Computer parts).
  const parentSlug = new Map(cats.map((c) => [c.slug, cats.find((x) => x.id === c.parentId)?.slug ?? c.slug]));
  return (
    <>
      <PageHead title="Point of sale" sub={`${store.name} · ${user.role === "cashier" ? "Cashier" : user.role === "manager" ? "Manager" : "Owner"}: ${user.name.split(" ")[0]} · ${new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Karachi" })}`} />
      <Pos storeId={store.id} role={user.role} products={products.map((p) => ({ id: p.id, name: p.name, sku: p.sku, price: p.salePrice, image: p.image, stock: p.stock, cat: parentSlug.get(p.categorySlug) ?? p.categorySlug, eligible: p.installmentEligible, warrantyMonths: p.warrantyMonths }))}
        cats={cats.filter((c) => !c.parentId).map((c) => ({ slug: c.slug, name: c.name }))} />
    </>
  );
}
