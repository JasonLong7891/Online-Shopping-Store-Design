/** Fixed categorical order: store #1 yellow (brand), #2 orange, #3 teal, then blue, pink, green, violet, red. */
export const SERIES = ["#ca8a04", "#ea580c", "#0d9488", "#2563eb", "#db2777", "#16a34a", "#7c3aed", "#dc2626"];
export const seriesColor = (i: number) => SERIES[i % SERIES.length];
