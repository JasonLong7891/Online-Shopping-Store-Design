import type { ReactNode } from "react";
export function PageHead({ title, sub, children }: { title: string; sub?: ReactNode; children?: ReactNode }) {
  return (
    <div className="mb-6 -mt-1 flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="text-[28px] font-extrabold tracking-tight">{title}</h1>{sub && <p className="text-sm text-mut">{sub}</p>}</div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}
