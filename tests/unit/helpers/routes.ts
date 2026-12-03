import { existsSync, readdirSync } from "node:fs";
import path from "node:path";

const APP = path.join(import.meta.dirname, "../../../src/app");

/** True if `href` resolves to a route with a page file under src/app (route groups ignored, [dynamic] segments matched). */
export function routeExists(href: string): boolean {
  const parts = href.split("?")[0].split("/").filter(Boolean);
  const roots = ["(portals)", "(public)", "(auth)", ""];
  return roots.some((r) => walk(path.join(APP, r), parts));
}

function walk(dir: string, parts: string[]): boolean {
  if (!existsSync(dir)) return false;
  if (parts.length === 0) return existsSync(path.join(dir, "page.tsx"));
  const [head, ...rest] = parts;
  const names = readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name);
  const candidates = [head, ...names.filter((n) => /^\[[^\]]+\]$/.test(n))];
  return candidates.some((c) => names.includes(c) && walk(path.join(dir, c), rest));
}
