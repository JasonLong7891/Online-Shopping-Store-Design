"use client";
import { useRouter } from "next/navigation";
import { CreditCard } from "lucide-react";
import { PlanBuilder } from "./plan-builder";

/** Plan builder on the product page; "Apply" goes straight to checkout with the chosen plan. */
export function ProductBuy({ productId, price, eligible, inStock }: { productId: number; price: number; eligible: boolean; inStock: boolean }) {
  const router = useRouter();
  if (!eligible) return <div className="card flex items-center gap-3 p-5 text-sm text-gray-600"><span className="icon-chip size-10"><CreditCard className="size-5" /></span>This item is sold for full payment only: card, JazzCash, Easypaisa, Raast or cash in store.</div>;
  return <PlanBuilder price={price} onApply={inStock ? (down, months) => router.push(`/checkout?buy=${productId}&mode=installment&down=${down}&months=${months}`) : undefined} />;
}
