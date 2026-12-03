import { describe, expect, it } from "vitest";
import { safeNext } from "@/lib/auth/redirects";

describe("safeNext (open-redirect protection)", () => {
  it.each(["/citizen", "/citizen/alerts/AL-101", "/government/reports?tab=pending", "/account", "/account/access", "/rescue", "/donor"])(
    "allows %s",
    (p) => expect(safeNext(p, "/x")).toBe(p),
  );
  it.each([
    "https://evil.example/citizen",
    "http://evil.example",
    "//evil.example",
    "///evil.example",
    "/\\evil.example",
    "\\\\evil.example",
    "/citizen\\..\\..",
    "javascript:alert(1)",
    "data:text/html,x",
    "/login",
    "/api/health",
    "/_next/static/x.js",
    "citizen",
    "",
    "/%2f%2fevil.example",
    "/citizen/%5C",
    "/citizen\n/evil",
    "/citizen\u0000",
    "/" + "a".repeat(600),
  ])("rejects %j", (p) => expect(safeNext(p, "/fallback")).toBe("/fallback"));
  it("handles null and undefined", () => {
    expect(safeNext(null, "/f")).toBe("/f");
    expect(safeNext(undefined)).toBe("/");
  });
  it("does not allow look-alike area names", () => {
    expect(safeNext("/citizens", "/f")).toBe("/f");
    expect(safeNext("/accountant", "/f")).toBe("/f");
  });
});
