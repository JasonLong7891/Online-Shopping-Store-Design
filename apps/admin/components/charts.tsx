"use client";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, BarChart, Bar, Legend } from "recharts";
import { rs, rsShort } from "@store/core";

import { SERIES, seriesColor } from "@/lib/colors";
const fmtDay = (d: string) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const axis = { stroke: "#9ca3af", fontSize: 11, tickLine: false, axisLine: false } as const;

function TipBox({ active, payload, label, labelFmt }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string; labelFmt?: (l: string) => string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-line bg-white px-3 py-2 text-xs shadow-lg">
      <div className="mb-1 font-semibold">{labelFmt ? labelFmt(String(label)) : label}</div>
      {payload.map((p) => <div key={p.name} className="flex items-center gap-2"><span className="size-2 rounded-full" style={{ background: p.color }} /><span className="text-mut">{p.name}</span><b className="ml-auto pl-3 num">{rs(p.value)}</b></div>)}
    </div>
  );
}

export function StoreLines({ data, stores }: { data: Record<string, number | string>[]; stores: { key: string; name: string; colorIndex: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="#eef0f4" />
        <XAxis dataKey="d" tickFormatter={fmtDay} {...axis} minTickGap={40} />
        <YAxis tickFormatter={(v) => rsShort(v).replace("Rs ", "")} {...axis} width={48} />
        <Tooltip content={<TipBox labelFmt={fmtDay} />} cursor={{ stroke: "#9ca3af", strokeDasharray: "3 3" }} />
        {stores.map((s) => <Line key={s.key} type="linear" dataKey={s.key} name={s.name} stroke={seriesColor(s.colorIndex)} strokeWidth={2} dot={false} activeDot={{ r: 5, strokeWidth: 2, stroke: "#fff" }} />)}
      </LineChart>
    </ResponsiveContainer>
  );
}

export function Spark({ values, colorIndex }: { values: number[]; colorIndex: number }) {
  return (
    <ResponsiveContainer width={150} height={36}>
      <LineChart data={values.map((v, i) => ({ i, v }))}><Line dataKey="v" stroke={seriesColor(colorIndex)} strokeWidth={2} dot={false} isAnimationActive={false} /></LineChart>
    </ResponsiveContainer>
  );
}

/** Stacked bars: full payment vs installment sales per period. */
export function SalesBars({ data, grain }: { data: { period: string; full: number; installment: number }[]; grain: "day" | "month" | "year" }) {
  const f = (p: string) => grain === "day" ? fmtDay(p) : grain === "month" ? new Date(p).toLocaleDateString("en-GB", { month: "short", year: "2-digit" }) : p.slice(0, 4);
  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barCategoryGap="22%">
        <CartesianGrid vertical={false} stroke="#eef0f4" />
        <XAxis dataKey="period" tickFormatter={f} {...axis} minTickGap={16} />
        <YAxis tickFormatter={(v) => rsShort(v).replace("Rs ", "")} {...axis} width={48} />
        <Tooltip content={<TipBox labelFmt={f} />} cursor={{ fill: "#f3f4f6" }} />
        <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
        <Bar dataKey="full" name="Paid in full" stackId="a" fill={SERIES[0]} stroke="#fff" strokeWidth={1} />
        <Bar dataKey="installment" name="Installments" stackId="a" fill={SERIES[1]} radius={[4, 4, 0, 0]} stroke="#fff" strokeWidth={1} />
      </BarChart>
    </ResponsiveContainer>
  );
}
