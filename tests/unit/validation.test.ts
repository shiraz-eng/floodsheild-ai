import { describe, expect, it } from "vitest";
import { damageReportSchema, fieldErrors, helpRequestSchema } from "@/lib/validation/reports";

const ok = {
  category: "Rescue assistance",
  areaId: "a-riverside",
  location: "Elm Street 14",
  description: "Water entering the ground floor.",
  people: "3",
};

describe("helpRequestSchema", () => {
  it("accepts a valid request and coerces people to a number", () => {
    const r = helpRequestSchema.safeParse(ok);
    expect(r.success).toBe(true);
    if (r.success) expect(r.data.people).toBe(3);
  });
  it("rejects missing/short fields with the user-facing messages", () => {
    const r = helpRequestSchema.safeParse({ category: "", areaId: "", location: "ab", description: "short", people: "1" });
    expect(r.success).toBe(false);
    if (!r.success) {
      const e = fieldErrors(r.error.issues);
      expect(e.category).toBe("Choose a category.");
      expect(e.areaId).toBe("Choose your area.");
      expect(e.location).toMatch(/at least 3 characters/);
      expect(e.description).toMatch(/at least 10 characters/);
    }
  });
  it.each(["-1", "501", "2.5", "abc"])("rejects people=%s", (people) => {
    const r = helpRequestSchema.safeParse({ ...ok, people });
    expect(r.success).toBe(false);
    if (!r.success) expect(fieldErrors(r.error.issues).people).toBe("Enter a whole number from 0 to 500.");
  });
  it("rejects unknown categories and over-long text", () => {
    expect(helpRequestSchema.safeParse({ ...ok, category: "Pizza" }).success).toBe(false);
    expect(helpRequestSchema.safeParse({ ...ok, description: "x".repeat(2001) }).success).toBe(false);
  });
});

describe("damageReportSchema", () => {
  it("accepts a valid report (no people field)", () => {
    expect(
      damageReportSchema.safeParse({
        category: "Home damage",
        areaId: "a-north",
        location: "Orchard Road",
        description: "Wall collapsed overnight.",
      }).success,
    ).toBe(true);
  });
  it("rejects a help-request category", () => {
    expect(
      damageReportSchema.safeParse({
        category: "Medical support",
        areaId: "a-north",
        location: "Orchard Road",
        description: "Wall collapsed overnight.",
      }).success,
    ).toBe(false);
  });
});
