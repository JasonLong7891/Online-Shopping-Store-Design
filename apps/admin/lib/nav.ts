import type { LucideIcon } from "lucide-react";
import { ArrowLeftRight, Boxes, Building2, CalendarClock, Cctv, LayoutDashboard, PieChart, Settings, ShieldCheck, ShoppingCart, Sun, TrendingUp, Truck, Undo2, UserCog, Users, Wallet } from "lucide-react";
import type { Role } from "./session";
export interface NavItem { href: string; label: string; icon: LucideIcon; roles?: Role[] }
const MGR: Role[] = ["owner", "manager"];
export const NAV: { group: string; items: NavItem[] }[] = [
  { group: "Main", items: [{ href: "/", label: "Overview", icon: LayoutDashboard }, { href: "/pos", label: "Point of sale", icon: ShoppingCart }, { href: "/sales", label: "Sales", icon: TrendingUp }] },
  { group: "Store", items: [{ href: "/stock", label: "Stock", icon: Boxes }, { href: "/transfers", label: "Transfers", icon: ArrowLeftRight, roles: MGR }, { href: "/vendors", label: "Vendors", icon: Truck, roles: MGR }, { href: "/expenses", label: "Expenses", icon: Wallet }, { href: "/reports", label: "Profit & Loss", icon: PieChart, roles: MGR }] },
  { group: "Customers", items: [{ href: "/installments", label: "Installments", icon: CalendarClock }, { href: "/customers", label: "Customers", icon: Users }, { href: "/returns", label: "Returns", icon: Undo2, roles: MGR }, { href: "/solar", label: "Solar requests", icon: Sun }] },
  { group: "Security", items: [{ href: "/cameras", label: "Cameras", icon: Cctv, roles: MGR }, { href: "/audit", label: "Audit log", icon: ShieldCheck, roles: ["owner"] }] },
  { group: "Setup", items: [{ href: "/stores", label: "Stores", icon: Building2, roles: ["owner"] }, { href: "/staff", label: "Staff & roles", icon: UserCog, roles: ["owner"] }, { href: "/settings", label: "Settings", icon: Settings, roles: ["owner"] }] },
];
