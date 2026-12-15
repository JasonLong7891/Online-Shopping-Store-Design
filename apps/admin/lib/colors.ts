/** Fixed categorical order (validated palette): store #1 blue, #2 orange, #3 aqua, then yellow, magenta, green, violet, red. */
export const SERIES = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17", "#6a4ce2", "#ec4647"];
export const seriesColor = (i: number) => SERIES[i % SERIES.length];
