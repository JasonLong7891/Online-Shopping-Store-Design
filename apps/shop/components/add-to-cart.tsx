"use client";
import { useTransition, useState } from "react";
import { Check, Loader2, ShoppingCart } from "lucide-react";
import { addToCart } from "@/app/cart/actions";

export function AddToCart({ productId, disabled, className = "btn-primary w-full" }: { productId: number; disabled?: boolean; className?: string }) {
  const [pending, start] = useTransition();
  const [done, setDone] = useState(false);
  return (
    <button type="button" className={className} disabled={disabled || pending}
      onClick={() => start(async () => { await addToCart(productId); setDone(true); setTimeout(() => setDone(false), 1500); })}>
      {disabled ? "Out of stock"
        : pending ? <><Loader2 className="size-4 animate-spin" />Adding…</>
        : done ? <><Check className="size-4" />Added</>
        : <><ShoppingCart className="size-4" />Add to cart</>}
    </button>
  );
}
