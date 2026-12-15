"use client";
import { useRouter } from "next/navigation";
import { PlanBuilder } from "./plan-builder";

/** Plan builder on the product page; "Apply" goes straight to checkout with the chosen plan. */
export function ProductBuy({ productId, price, eligible, inStock }: { productId: number; price: number; eligible: boolean; inStock: boolean }) {
  const router = useRouter();
  if (!eligible) return <div className="card p-5 text-sm text-mut">This item is sold for full payment only.</div>;
  return <PlanBuilder price={price} onApply={inStock ? (down, months) => router.push(`/checkout?buy=${productId}&mode=installment&down=${down}&months=${months}`) : undefined} />;
}
