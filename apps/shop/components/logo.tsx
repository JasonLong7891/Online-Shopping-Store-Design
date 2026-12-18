import Link from "next/link";
import { ShoppingBag } from "lucide-react";

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link href="/" className="group flex items-center gap-2.5" aria-label="YourStore home">
      <span className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-yellow-400 to-yellow-600 text-white shadow-md transition-transform duration-300 group-hover:rotate-[-6deg]">
        <ShoppingBag className="size-5" strokeWidth={2.4} />
      </span>
      {!compact && (
        <span className="hidden whitespace-nowrap leading-none sm:block">
          <b className="block text-xl font-extrabold tracking-tighter text-gradient">YourStore</b>
          <span className="text-[10.5px] font-medium text-gray-500">Electronics · easy installments</span>
        </span>
      )}
    </Link>
  );
}
