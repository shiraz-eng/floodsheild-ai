import { describe, expect, it } from "vitest";
import { cn } from "@/lib/utilities/cn";
import { fmtDateTime, fmtTime, pct, relTime, titleCase } from "@/lib/utilities/format";

describe("cn", () => {
  it("merges conflicting Tailwind classes, last one wins", () => {
    expect(cn("px-2", "px-4")).toBe("px-4");
    expect(cn("a", false && "b", undefined, "c")).toBe("a c");
  });
});

describe("format (scenario clock 2026-12-02T09:00Z, UTC, deterministic)", () => {
  it("fmtTime / fmtDateTime", () => {
    expect(fmtTime("2026-12-02T08:45:00Z")).toBe("08:45");
    expect(fmtDateTime("2026-12-02T08:45:00Z")).toBe("2 Dec, 08:45");
    expect(fmtTime(null)).toBe("—");
    expect(fmtDateTime(undefined)).toBe("—");
  });
  it("relTime is relative to the scenario clock and never negative", () => {
    expect(relTime("2026-12-02T08:45:00Z")).toBe("15 min ago");
    expect(relTime("2026-12-02T07:00:00Z")).toBe("2 h ago");
    expect(relTime("2026-12-01T09:00:00Z")).toBe("1 d ago");
    expect(relTime("2026-12-02T09:30:00Z")).toBe("Just now");
    expect(relTime(null)).toBe("—");
  });
  it("pct handles zero and rounds", () => {
    expect(pct(1, 3)).toBe(33);
    expect(pct(5, 0)).toBe(0);
  });
  it("titleCase", () => {
    expect(titleCase("under_review")).toBe("Under review");
  });
});
