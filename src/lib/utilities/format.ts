import { SCENARIO_NOW } from "@/data/demo/scenario";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const p2 = (n: number) => String(n).padStart(2, "0");

/** "08:45" in scenario time (UTC), deterministic for SSR/hydration. */
export function fmtTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return `${p2(d.getUTCHours())}:${p2(d.getUTCMinutes())}`;
}

/** "2 Dec, 08:45" in scenario time. */
export function fmtDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}, ${fmtTime(iso)}`;
}

/** Relative to the scenario clock ("12 min ago"). New items created after the scenario clock read "just now". */
export function relTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const mins = Math.round((new Date(SCENARIO_NOW).getTime() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  const h = Math.floor(mins / 60);
  if (h < 24) return `${h} h ago`;
  return `${Math.floor(h / 24)} d ago`;
}

export const pct = (a: number, b: number) => (b === 0 ? 0 : Math.round((a / b) * 100));

export const titleCase = (s: string) => s.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
