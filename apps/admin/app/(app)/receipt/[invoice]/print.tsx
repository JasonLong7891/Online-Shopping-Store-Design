"use client";
export function PrintButton() { return <button onClick={() => window.print()} className="btn-dark mt-4 w-full font-sans print:hidden">🖨 Print</button>; }
