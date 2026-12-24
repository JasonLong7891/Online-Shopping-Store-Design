/**
 * Home solar sizing and pricing. Pure functions: the solar site, the admin and the tests all use them.
 *
 * Sizing, in short:
 *   daily energy (kWh)   = sum of watts x quantity x hours a day
 *   panel size (kW)      = daily energy / (city peak sun hours x 0.8 losses)
 *   inverter (kW)        = max(load that can run at once x 1.25, panel kW / 1.3), rounded up to a standard size
 *   battery (kWh)        = backup load x backup hours / (0.9 depth of discharge x 0.95 inverter efficiency)
 */

export type SystemType = "on-grid" | "hybrid" | "off-grid";

export interface Appliance {
  key: string;
  name: string;
  watts: number;
  qty: number;
  dayHours: number; // 7am to 6pm
  nightHours: number;
  /** Start-up current as a multiple of running watts: motors and non-inverter ACs. */
  surge?: number;
  /** Short bursts (iron, microwave, kettle, pump): only the biggest one is counted as running at once. */
  intermittent?: boolean;
  /** Keep running on battery during load shedding. */
  backup?: boolean;
}

export interface DesignInput {
  appliances: Appliance[];
  city: string;
  type: SystemType;
  backupHours: number;
  gridPrice: number; // Rs per unit on your bill
  buybackPrice: number; // Rs per exported unit under net billing
}

/** Approximate yearly average peak sun hours on a tilted roof. */
export const CITIES: { name: string; psh: number }[] = [
  { name: "Lahore", psh: 4.8 }, { name: "Karachi", psh: 5.3 }, { name: "Islamabad", psh: 4.7 }, { name: "Rawalpindi", psh: 4.7 },
  { name: "Faisalabad", psh: 5.0 }, { name: "Multan", psh: 5.2 }, { name: "Gujranwala", psh: 4.8 }, { name: "Sialkot", psh: 4.7 },
  { name: "Bahawalpur", psh: 5.3 }, { name: "Peshawar", psh: 4.8 }, { name: "Hyderabad", psh: 5.4 }, { name: "Sukkur", psh: 5.3 },
  { name: "Quetta", psh: 5.8 },
];

export const PERFORMANCE_RATIO = 0.8;
export const BATTERY_DOD = 0.9;
export const INVERTER_EFF = 0.95;
export const DEFAULT_PANEL_W = 585;
export const SQFT_PER_PANEL = 32; // a 585 W panel is about 2.6 m2, plus walking space
const INVERTER_SIZES = [1, 1.5, 2, 3, 3.6, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30];

/** Typical average running watts (fridges and inverter ACs cycle, so they draw less than the label's maximum). */
export const APPLIANCE_PRESETS: Omit<Appliance, "qty" | "dayHours" | "nightHours" | "backup">[] = [
  { key: "fan", name: "Ceiling fan", watts: 80 },
  { key: "dc-fan", name: "DC inverter fan", watts: 35 },
  { key: "led", name: "LED bulb", watts: 12 },
  { key: "tube", name: "LED tube light", watts: 20 },
  { key: "fridge", name: "Refrigerator", watts: 150, surge: 3 },
  { key: "freezer", name: "Deep freezer", watts: 180, surge: 3 },
  { key: "ac1", name: "Inverter AC 1 ton", watts: 800, surge: 1.5 },
  { key: "ac15", name: "Inverter AC 1.5 ton", watts: 1100, surge: 1.5 },
  { key: "ac2", name: "Inverter AC 2 ton", watts: 1500, surge: 1.5 },
  { key: "ac15n", name: "Non-inverter AC 1.5 ton", watts: 1800, surge: 3 },
  { key: "cooler", name: "Air cooler", watts: 180 },
  { key: "tv", name: "LED TV", watts: 100 },
  { key: "router", name: "Wi-Fi router", watts: 15 },
  { key: "laptop", name: "Laptop", watts: 65 },
  { key: "pc", name: "Desktop computer", watts: 300 },
  { key: "washer", name: "Washing machine", watts: 500, surge: 2, intermittent: true },
  { key: "iron", name: "Iron", watts: 1000, intermittent: true },
  { key: "microwave", name: "Microwave oven", watts: 1200, intermittent: true },
  { key: "kettle", name: "Electric kettle", watts: 1500, intermittent: true },
  { key: "motor05", name: "Water motor 0.5 HP", watts: 375, surge: 3, intermittent: true },
  { key: "motor1", name: "Water motor 1 HP", watts: 750, surge: 3, intermittent: true },
  { key: "geyser", name: "Electric geyser", watts: 2000, intermittent: true },
];

/** A typical 2-3 bedroom house, used as the starting point of the calculator. */
export const STARTER_HOME: Appliance[] = [
  { ...preset("fan"), qty: 5, dayHours: 8, nightHours: 8, backup: true },
  { ...preset("led"), qty: 10, dayHours: 0, nightHours: 6, backup: true },
  { ...preset("fridge"), qty: 1, dayHours: 11, nightHours: 13, backup: true },
  { ...preset("ac15"), qty: 1, dayHours: 6, nightHours: 4, backup: false },
  { ...preset("tv"), qty: 1, dayHours: 2, nightHours: 4, backup: true },
  { ...preset("router"), qty: 1, dayHours: 11, nightHours: 13, backup: true },
  { ...preset("motor05"), qty: 1, dayHours: 1, nightHours: 0, backup: false },
  { ...preset("iron"), qty: 1, dayHours: 0.5, nightHours: 0, backup: false },
];

export function preset(key: string) {
  const p = APPLIANCE_PRESETS.find((a) => a.key === key);
  if (!p) throw new Error(`unknown appliance ${key}`);
  return { ...p };
}

export const DEFAULT_DESIGN: DesignInput = { appliances: STARTER_HOME, city: "Lahore", type: "hybrid", backupHours: 4, gridPrice: 55, buybackPrice: 10 };

export interface Sizing {
  dailyKwh: number;
  dayKwh: number;
  nightKwh: number;
  monthlyUnits: number;
  runningW: number; // what can run at the same time
  surgeW: number;
  backupW: number;
  psh: number;
  panelW: number;
  panels: number;
  pvKw: number;
  inverterKw: number;
  batteryKwh: number;
  roofSqft: number;
  monthlyGeneration: number;
  selfUsedUnits: number;
  exportedUnits: number;
  monthlySaving: number;
  notes: string[];
}

const round = (n: number, d = 1) => Math.round(n * 10 ** d) / 10 ** d;

export function size(input: DesignInput, panelW = DEFAULT_PANEL_W): Sizing {
  const list = input.appliances.filter((a) => a.qty > 0 && a.watts > 0);
  const wh = (a: Appliance, h: number) => a.watts * a.qty * Math.min(24, Math.max(0, h));
  const dayKwh = list.reduce((s, a) => s + wh(a, a.dayHours), 0) / 1000;
  const nightKwh = list.reduce((s, a) => s + wh(a, a.nightHours), 0) / 1000;
  const dailyKwh = dayKwh + nightKwh;

  const steady = list.filter((a) => !a.intermittent).reduce((s, a) => s + a.watts * a.qty, 0);
  const bursts = list.filter((a) => a.intermittent).map((a) => a.watts);
  const runningW = steady + (bursts.length ? Math.max(...bursts) : 0);
  const surgeW = runningW + Math.max(0, ...list.map((a) => (Math.max(1, a.surge ?? 1) - 1) * a.watts));
  const backupList = list.filter((a) => a.backup);
  const backupW = backupList.filter((a) => !a.intermittent).reduce((s, a) => s + a.watts * a.qty, 0);

  const psh = CITIES.find((c) => c.name === input.city)?.psh ?? 4.8;
  const notes: string[] = [];

  // Off-grid has to cover battery losses and a margin for hazy days.
  const need = input.type === "off-grid" ? dayKwh + nightKwh / (BATTERY_DOD * INVERTER_EFF) * 1.0 : dailyKwh;
  const margin = input.type === "off-grid" ? 1.15 : 1;
  const rawKw = (need * margin) / (psh * PERFORMANCE_RATIO);
  const panels = Math.max(input.type === "off-grid" ? 2 : 4, Math.ceil((rawKw * 1000) / panelW));
  const pvKw = round((panels * panelW) / 1000, 2);

  const forLoad = (runningW * 1.25) / 1000;
  const forPanels = input.type === "off-grid" ? 0 : pvKw / 1.3;
  let inverterKw = INVERTER_SIZES.find((s) => s >= Math.max(forLoad, forPanels)) ?? INVERTER_SIZES[INVERTER_SIZES.length - 1];
  if (surgeW / 1000 > inverterKw * 2) {
    inverterKw = INVERTER_SIZES.find((s) => s * 2 >= surgeW / 1000) ?? inverterKw;
    notes.push("The inverter is one size up to handle the start-up surge of your motor or non-inverter AC.");
  }

  let batteryKwh = 0;
  if (input.type === "hybrid") {
    batteryKwh = (backupW * Math.max(0, input.backupHours)) / 1000 / (BATTERY_DOD * INVERTER_EFF);
    if (!backupW) notes.push("No appliance is ticked to run during load shedding, so no battery is included.");
  } else if (input.type === "off-grid") {
    batteryKwh = nightKwh / (BATTERY_DOD * INVERTER_EFF);
  }
  batteryKwh = round(batteryKwh, 1);

  const monthlyGeneration = Math.round(pvKw * psh * PERFORMANCE_RATIO * 30);
  // Units used straight from the panels or the battery; the rest are exported (on-grid and hybrid only).
  const usable = Math.min(dailyKwh, dayKwh + Math.min(nightKwh, batteryKwh * BATTERY_DOD * INVERTER_EFF)) * 30;
  const selfUsedUnits = Math.round(Math.min(monthlyGeneration, input.type === "off-grid" ? dailyKwh * 30 : usable));
  const exportedUnits = input.type === "off-grid" ? 0 : Math.max(0, monthlyGeneration - selfUsedUnits);
  const monthlySaving = Math.round(selfUsedUnits * input.gridPrice + exportedUnits * input.buybackPrice);

  if (input.type === "on-grid" && nightKwh > dayKwh) notes.push("Most of your use is at night. Under net billing a hybrid system with a battery will save more.");
  if (input.type === "off-grid" && dailyKwh > 25) notes.push("Off-grid at this size needs a very large battery. A hybrid system usually costs much less.");

  return {
    dailyKwh: round(dailyKwh, 1), dayKwh: round(dayKwh, 1), nightKwh: round(nightKwh, 1), monthlyUnits: Math.round(dailyKwh * 30),
    runningW: Math.round(runningW), surgeW: Math.round(surgeW), backupW: Math.round(backupW), psh, panelW, panels, pvKw, inverterKw, batteryKwh,
    roofSqft: panels * SQFT_PER_PANEL, monthlyGeneration, selfUsedUnits, exportedUnits, monthlySaving, notes,
  };
}

/* ---------------------------------------------------------------------------------------------------------- */
/* Pricing                                                                                                     */
/* ---------------------------------------------------------------------------------------------------------- */

/**
 * Market rates used when the store has no matching product in stock. Pakistan, December 2026.
 * Edit these when prices move; every quote line priced from them is marked "estimate".
 */
export const SOLAR_RATES = {
  updated: "December 2026",
  panelPerWatt: 45,
  inverter: { "on-grid": (kw: number) => 20_000 + 25_000 * kw, hybrid: (kw: number) => 25_000 + 37_000 * kw, "off-grid": (kw: number) => 20_000 + 30_000 * kw },
  batteryPerKwh: 26_000,
  batteryModuleKwh: 5,
  structurePerPanel: 7_000,
  cablesPerKw: 12_000, // DC and AC cables, breakers, surge protection, distribution box, earthing
  labourPerKw: 8_000,
  transport: 10_000,
  netBilling: 60_000, // bidirectional meter, DISCO application and paperwork (on-grid and hybrid)
  nepraFeePerKwAbove25: 1_000,
};

export interface ProductOption {
  id: number;
  name: string;
  slug: string;
  sku: string;
  image: string | null;
  price: number;
  panelW?: number;
  inverterKw?: number;
  inverterType?: SystemType;
  batteryKwh?: number;
}

export interface QuoteLine {
  kind: "panels" | "inverter" | "battery" | "structure" | "cables" | "labour" | "transport" | "net-billing" | "nepra";
  label: string;
  detail?: string;
  qty: number;
  unitPrice: number;
  total: number;
  product?: ProductOption;
  estimate: boolean;
}

export interface Quote { sizing: Sizing; lines: QuoteLine[]; equipment: number; installation: number; total: number; paybackYears: number | null }

/** Picks real products when the store has them and prices everything else from SOLAR_RATES. */
export function quote(input: DesignInput, catalogue: ProductOption[] = []): Quote {
  const panels = catalogue.filter((p) => p.panelW && p.panelW >= 500 && p.panelW <= 720 && p.price > 0);
  const panel = panels.sort((a, b) => a.price / a.panelW! - b.price / b.panelW!)[0];
  const s = size(input, panel?.panelW ?? DEFAULT_PANEL_W);
  const lines: QuoteLine[] = [];
  const add = (l: Omit<QuoteLine, "total">) => lines.push({ ...l, total: Math.round(l.qty * l.unitPrice) });

  add(panel
    ? { kind: "panels", label: panel.name, detail: `${s.panels} x ${panel.panelW} W = ${s.pvKw} kW`, qty: s.panels, unitPrice: panel.price, product: panel, estimate: false }
    : { kind: "panels", label: `Tier-1 ${s.panelW} W solar panel`, detail: `${s.panels} x ${s.panelW} W = ${s.pvKw} kW`, qty: s.panels, unitPrice: s.panelW * SOLAR_RATES.panelPerWatt, estimate: true });

  const inverters = catalogue.filter((p) => p.inverterKw && p.price > 0 && (p.inverterType ?? "hybrid") === input.type && p.inverterKw >= s.inverterKw)
    .sort((a, b) => a.inverterKw! - b.inverterKw! || a.price - b.price);
  const inv = inverters.find((p) => p.inverterKw! <= s.inverterKw * 1.6);
  const typeName = input.type === "on-grid" ? "on-grid" : input.type === "hybrid" ? "hybrid" : "off-grid";
  add(inv
    ? { kind: "inverter", label: inv.name, detail: `${inv.inverterKw} kW ${typeName} inverter`, qty: 1, unitPrice: inv.price, product: inv, estimate: false }
    : { kind: "inverter", label: `${s.inverterKw} kW ${typeName} inverter`, qty: 1, unitPrice: Math.round(SOLAR_RATES.inverter[input.type](s.inverterKw) / 500) * 500, estimate: true });

  if (s.batteryKwh > 0) {
    const mods = catalogue.filter((p) => p.batteryKwh && p.batteryKwh >= 2.4 && p.batteryKwh <= 16 && p.price > 0)
      .sort((a, b) => a.price / a.batteryKwh! - b.price / b.batteryKwh!);
    const mod = mods[0];
    if (mod) {
      const n = Math.max(1, Math.ceil(s.batteryKwh / mod.batteryKwh!));
      add({ kind: "battery", label: mod.name, detail: `${n} x ${mod.batteryKwh} kWh for ${s.batteryKwh} kWh`, qty: n, unitPrice: mod.price, product: mod, estimate: false });
    } else {
      const n = Math.max(1, Math.ceil(s.batteryKwh / SOLAR_RATES.batteryModuleKwh));
      add({ kind: "battery", label: `${SOLAR_RATES.batteryModuleKwh} kWh lithium (LiFePO4) battery`, detail: `${n} x ${SOLAR_RATES.batteryModuleKwh} kWh for ${s.batteryKwh} kWh`, qty: n, unitPrice: SOLAR_RATES.batteryModuleKwh * SOLAR_RATES.batteryPerKwh, estimate: true });
    }
  }

  const equipment = lines.reduce((t, l) => t + l.total, 0);
  add({ kind: "structure", label: "Mounting structure (galvanised steel)", detail: "per panel", qty: s.panels, unitPrice: SOLAR_RATES.structurePerPanel, estimate: true });
  add({ kind: "cables", label: "Cables, breakers, surge protection and earthing", detail: "per kW", qty: s.pvKw, unitPrice: SOLAR_RATES.cablesPerKw, estimate: true });
  add({ kind: "labour", label: "Installation and commissioning", detail: "per kW", qty: s.pvKw, unitPrice: SOLAR_RATES.labourPerKw, estimate: true });
  add({ kind: "transport", label: "Transport to site", qty: 1, unitPrice: SOLAR_RATES.transport, estimate: true });
  if (input.type !== "off-grid") {
    add({ kind: "net-billing", label: "Net billing: bidirectional meter and DISCO application", qty: 1, unitPrice: SOLAR_RATES.netBilling, estimate: true });
    if (s.pvKw > 25) add({ kind: "nepra", label: "NEPRA one-time fee (systems above 25 kW)", detail: "per kW", qty: s.pvKw, unitPrice: SOLAR_RATES.nepraFeePerKwAbove25, estimate: false });
  }
  const total = lines.reduce((t, l) => t + l.total, 0);
  return { sizing: s, lines, equipment, installation: total - equipment, total, paybackYears: s.monthlySaving > 0 ? round(total / s.monthlySaving / 12, 1) : null };
}

/* ---------------------------------------------------------------------------------------------------------- */
/* Reading specs from product names                                                                            */
/* ---------------------------------------------------------------------------------------------------------- */

export function panelWatts(name: string): number | undefined {
  const m = name.match(/\b(\d{3})\s?(w|watts?|wp)\b/i);
  const w = m ? Number(m[1]) : NaN;
  return w >= 300 && w <= 750 ? w : undefined;
}

export function inverterSpec(name: string): { kw?: number; type: SystemType } {
  const n = name.toLowerCase();
  const type: SystemType = /off[- ]?grid/.test(n) ? "off-grid" : /on[- ]?grid|grid[- ]?tie/.test(n) ? "on-grid" : "hybrid";
  const kw = n.match(/\b(\d{1,2}(?:\.\d)?)\s?kw\b/)?.[1] ?? n.match(/\b(\d{1,2}(?:\.\d)?)\s?kva\b/)?.[1];
  const w = n.match(/\b(\d{4,5})\s?w\b/)?.[1];
  const value = kw ? Number(kw) : w ? Number(w) / 1000 : undefined;
  return { kw: value && value >= 0.5 && value <= 60 ? value : undefined, type };
}

export function batteryKwh(name: string): number | undefined {
  const n = name.toLowerCase();
  const kwh = n.match(/\b(\d{1,2}(?:\.\d{1,2})?)\s?kwh\b/)?.[1];
  if (kwh) return Number(kwh);
  const ah = n.match(/\b(\d{2,3})\s?ah\b/)?.[1];
  const v = n.match(/\b(12|24|25\.6|48|51\.2)\s?v\b/)?.[1];
  return ah && v ? round((Number(ah) * Number(v)) / 1000, 2) : undefined;
}

/* ---------------------------------------------------------------------------------------------------------- */
/* Designs travel in the address bar (?d=...) so a quote can be shared and reopened.                            */
/* ---------------------------------------------------------------------------------------------------------- */

type Packed = [string, string, number, number, number, number, number, number, number, number]; // key name watts qty day night surge intermittent backup reserved

export function encodeDesign(d: DesignInput): string {
  const rows: Packed[] = d.appliances.map((a) => [a.key, a.name, a.watts, a.qty, a.dayHours, a.nightHours, a.surge ?? 1, a.intermittent ? 1 : 0, a.backup ? 1 : 0, 0]);
  const json = JSON.stringify({ c: d.city, t: d.type, b: d.backupHours, g: d.gridPrice, x: d.buybackPrice, a: rows });
  const b64 = typeof btoa === "function" ? btoa(unescape(encodeURIComponent(json))) : Buffer.from(json, "utf8").toString("base64");
  return b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeDesign(s: string | null | undefined): DesignInput | null {
  if (!s || s.length > 12_000) return null;
  try {
    const b64 = s.replace(/-/g, "+").replace(/_/g, "/");
    const json = typeof atob === "function" ? decodeURIComponent(escape(atob(b64))) : Buffer.from(b64, "base64").toString("utf8");
    const v = JSON.parse(json);
    const num = (x: unknown, lo: number, hi: number, dflt: number) => (typeof x === "number" && Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : dflt);
    const type: SystemType = v.t === "on-grid" || v.t === "off-grid" ? v.t : "hybrid";
    const appliances: Appliance[] = (Array.isArray(v.a) ? v.a : []).slice(0, 60).map((r: unknown[]) => ({
      key: String(r[0] ?? "custom").slice(0, 40), name: String(r[1] ?? "Appliance").slice(0, 60),
      watts: num(r[2], 0, 20_000, 0), qty: Math.round(num(r[3], 0, 100, 0)), dayHours: num(r[4], 0, 11, 0), nightHours: num(r[5], 0, 13, 0),
      surge: num(r[6], 1, 6, 1), intermittent: r[7] === 1, backup: r[8] === 1,
    }));
    return { appliances, city: CITIES.some((c) => c.name === v.c) ? v.c : "Lahore", type, backupHours: num(v.b, 0, 24, 4), gridPrice: num(v.g, 1, 200, 55), buybackPrice: num(v.x, 0, 100, 10) };
  } catch { return null; }
}
