import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { formatDate, LANDING_POST_SLUGS, POSTS, POSTS_BY_SLUG, postText, readingMinutes, SOURCES } from "@/content/research";

// Guards the public research notes against drift from the evidence register (research/RESEARCH_EVIDENCE_REGISTER.csv).
describe("research posts", () => {
  it("have unique, url-safe slugs and the landing slugs exist", () => {
    const slugs = POSTS.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const s of slugs) expect(s).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    for (const s of LANDING_POST_SLUGS) expect(POSTS_BY_SLUG[s]).toBeDefined();
  });

  it("each post has a summary, at least one source, and cites only listed sources", () => {
    for (const p of POSTS) {
      expect(p.title.length).toBeGreaterThan(10);
      expect(p.summary.length).toBeGreaterThan(20);
      expect(p.sources.length).toBeGreaterThan(0);
      for (const id of p.sources) {
        expect(SOURCES[id], `${p.slug}: ${id}`).toBeDefined();
        expect(SOURCES[id].url).toMatch(/^https:\/\//);
      }
      const cited = new Set(postText(p).match(/\bS\d{2}\b/g) ?? []);
      for (const id of cited) expect(p.sources, `${p.slug} cites ${id} in text`).toContain(id);
    }
  });

  it("tables are rectangular and figures point at real files with alt text", () => {
    for (const p of POSTS) {
      for (const b of p.blocks) {
        if (b.type === "table") for (const r of b.rows) expect(r.length, `${p.slug}: ${r[0]}`).toBe(b.head.length);
        if (b.type === "figure") {
          expect(b.alt.length).toBeGreaterThan(20);
          expect(existsSync(join(process.cwd(), "public", b.src)), `${p.slug}: ${b.src}`).toBe(true);
        }
      }
    }
  });

  it("never states the unverified 2010 damage figure as fact, and never claims prediction or a partnership", () => {
    for (const p of POSTS) {
      const text = postText(p);
      if (/9\.7/.test(text)) expect(text.toLowerCase()).toContain("unverified");
      expect(text).not.toMatch(/\b(predicts|will predict|real-time flood (data|monitoring))\b/i);
      expect(text).not.toMatch(/partnered with|in partnership with|endorsed by/i);
    }
  });

  it("reading time and dates format sensibly", () => {
    for (const p of POSTS) expect(readingMinutes(p)).toBeGreaterThanOrEqual(1);
    expect(formatDate("2026-12-02")).toBe("2 Dec 2026");
  });
});
