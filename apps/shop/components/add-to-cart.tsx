"use client";
import { useTransition, useState } from "react";
import { addToCart } from "@/app/cart/actions";

export function AddToCart({ productId, disabled, className = "btn-dark w-full" }: { productId: number; disabled?: boolean; className?: string }) {
  const [pending, start] = useTransition();
  const [done, setDone] = useState(false);
  return (
    <button type="button" className={className} disabled={disabled || pending}
      onClick={() => start(async () => { await addToCart(productId); setDone(true); setTimeout(() => setDone(false), 1500); })}>
      {disabled ? "Out of stock" : pending ? "Adding…" : done ? "✓ Added" : "Add to cart"}
    </button>
  );
}
