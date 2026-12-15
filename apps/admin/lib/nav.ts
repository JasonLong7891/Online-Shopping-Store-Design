import type { Role } from "./session";
export interface NavItem { href: string; label: string; icon: string; roles?: Role[] }
const MGR: Role[] = ["owner", "manager"];
export const NAV: { group: string; items: NavItem[] }[] = [
  { group: "Main", items: [{ href: "/", label: "Overview", icon: "◧" }, { href: "/pos", label: "Point of sale", icon: "🧾" }, { href: "/sales", label: "Sales", icon: "📈" }] },
  { group: "Store", items: [{ href: "/stock", label: "Stock", icon: "▦" }, { href: "/transfers", label: "Transfers", icon: "⇄", roles: MGR }, { href: "/vendors", label: "Vendors", icon: "🚚", roles: MGR }, { href: "/expenses", label: "Expenses", icon: "▤" }, { href: "/reports", label: "Profit & Loss", icon: "◔", roles: MGR }] },
  { group: "Customers", items: [{ href: "/installments", label: "Installments", icon: "◷" }, { href: "/customers", label: "Customers", icon: "☺" }, { href: "/returns", label: "Returns", icon: "↺", roles: MGR }] },
  { group: "Security", items: [{ href: "/cameras", label: "Cameras", icon: "📹", roles: MGR }, { href: "/audit", label: "Audit log", icon: "🛡", roles: ["owner"] }] },
  { group: "Setup", items: [{ href: "/stores", label: "Stores", icon: "🏬", roles: ["owner"] }, { href: "/staff", label: "Staff & roles", icon: "👥", roles: ["owner"] }, { href: "/settings", label: "Settings", icon: "⚙", roles: ["owner"] }] },
];
