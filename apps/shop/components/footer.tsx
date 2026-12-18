import Link from "next/link";
import { BadgeCheck, CreditCard, MapPin, ShieldCheck } from "lucide-react";
import { Logo } from "./logo";

export function Footer() {
  const cols: [typeof MapPin, string, string][] = [
    [MapPin, "Stores", "Gulberg · DHA Phase 5 · Johar Town, Lahore"],
    [CreditCard, "Pay with", "Card, JazzCash, Easypaisa or Raast (via PayFast)"],
    [BadgeCheck, "FBR verified", "Every invoice is reported to FBR with a scannable QR"],
    [ShieldCheck, "Official warranty", "Brand warranty and year of make on every product"],
  ];
  return (
    <footer className="border-t border-gray-100 bg-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 md:grid-cols-[1.2fr_2fr] md:px-6">
        <div>
          <Logo />
          <p className="mt-4 max-w-xs text-sm text-gray-500">Electronics and home appliances in Lahore. Pay in full, or take it home today with only 30% down and easy monthly installments.</p>
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          {cols.map(([Icon, t, d]) => (
            <div key={t} className="flex gap-3">
              <span className="icon-chip size-10"><Icon className="size-5" /></span>
              <div><b className="text-sm text-gray-900">{t}</b><p className="mt-0.5 text-sm text-gray-500">{d}</p></div>
            </div>
          ))}
        </div>
      </div>
      <div className="border-t border-gray-100">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-gray-500 sm:flex-row md:px-6">
          <p>© {new Date().getFullYear()} YourStore. All rights reserved.</p>
          <nav className="flex flex-wrap justify-center gap-5 font-medium">
            <Link href="/shop" className="transition-colors hover:text-yellow-600">All products</Link>
            <Link href="/shop?installments=1" className="transition-colors hover:text-yellow-600">Installments</Link>
            <Link href="/account" className="transition-colors hover:text-yellow-600">My account</Link>
            <Link href="/cart" className="transition-colors hover:text-yellow-600">Cart</Link>
          </nav>
        </div>
      </div>
    </footer>
  );
}
