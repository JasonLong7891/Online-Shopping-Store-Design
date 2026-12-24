import { describe, expect, it } from "vitest";
import { DEFAULT_DESIGN, batteryKwh, decodeDesign, encodeDesign, inverterSpec, panelWatts, preset, quote, size } from "../src/solar";

describe("solar sizing", () => {
  it("sizes the starter home sensibly", () => {
    const s = size(DEFAULT_DESIGN);
    expect(s.dailyKwh).toBeGreaterThan(15);
    expect(s.dailyKwh).toBeLessThan(30);
    expect(s.pvKw).toBeGreaterThan(4);
    expect(s.pvKw).toBeLessThan(8);
    expect(s.inverterKw).toBeGreaterThanOrEqual(4);
    expect(s.batteryKwh).toBeGreaterThan(1);
    expect(s.panels * s.panelW / 1000).toBeCloseTo(s.pvKw, 1);
  });
  it("needs no battery on-grid and a bigger array off-grid", () => {
    const on = size({ ...DEFAULT_DESIGN, type: "on-grid" });
    const off = size({ ...DEFAULT_DESIGN, type: "off-grid" });
    expect(on.batteryKwh).toBe(0);
    expect(off.pvKw).toBeGreaterThan(on.pvKw);
    expect(off.batteryKwh).toBeGreaterThan(on.batteryKwh);
    expect(off.exportedUnits).toBe(0);
  });
  it("counts only the biggest short-burst appliance as running at once", () => {
    const s = size({ ...DEFAULT_DESIGN, appliances: [
      { ...preset("iron"), qty: 1, dayHours: 1, nightHours: 0 },
      { ...preset("kettle"), qty: 1, dayHours: 1, nightHours: 0 },
    ] });
    expect(s.runningW).toBe(1500);
  });
  it("prices a quote from store products when they exist, estimates otherwise", () => {
    const est = quote(DEFAULT_DESIGN);
    expect(est.lines.every((l) => l.kind === "nepra" || l.estimate)).toBe(true);
    expect(est.total).toBeGreaterThan(500_000);
    const real = quote(DEFAULT_DESIGN, [
      { id: 1, name: "Longi Hi-MO 7 590W", slug: "a", sku: "A", image: null, price: 26_000, panelW: 590 },
      { id: 2, name: "Inverex Nitrox 6kW Hybrid", slug: "b", sku: "B", image: null, price: 250_000, inverterKw: 6, inverterType: "hybrid" },
      { id: 3, name: "Pylontech 5.12kWh", slug: "c", sku: "C", image: null, price: 140_000, batteryKwh: 5.12 },
    ]);
    expect(real.lines.find((l) => l.kind === "panels")?.product?.id).toBe(1);
    expect(real.lines.find((l) => l.kind === "battery")?.product?.id).toBe(3);
    expect(real.sizing.panelW).toBe(590);
  });
  it("reads specs from product names", () => {
    expect(panelWatts("Jinko Tiger Neo N-Type 585W Bifacial")).toBe(585);
    expect(inverterSpec("Inverex Nitrox 6kW Hybrid Inverter")).toEqual({ kw: 6, type: "hybrid" });
    expect(inverterSpec("Solis 10kW On-Grid Inverter")).toEqual({ kw: 10, type: "on-grid" });
    expect(inverterSpec("Fronus PV 4200W Off Grid")).toEqual({ kw: 4.2, type: "off-grid" });
    expect(batteryKwh("Huawei LUNA2000 5kWh")).toBe(5);
    expect(batteryKwh("Lithium battery 51.2V 100Ah")).toBe(5.12);
  });
  it("round-trips a design through the address bar", () => {
    const d = decodeDesign(encodeDesign(DEFAULT_DESIGN))!;
    expect(d.appliances.length).toBe(DEFAULT_DESIGN.appliances.length);
    expect(size(d)).toEqual(size(DEFAULT_DESIGN));
    expect(decodeDesign("not-valid!!")).toBeNull();
  });
});
