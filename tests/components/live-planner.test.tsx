// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LivePlanner } from "@/features/ai-planner/live-planner";
import { assemblePlan } from "@/lib/ai/validate";
import { ruleBasedPlan } from "@/lib/ai/rules";
import { ctxFor, NOW } from "../ai/fixtures";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const output = (mode: "rule_fallback" | "ai") => {
  const ctx = ctxFor("citizen");
  return assemblePlan(ruleBasedPlan(ctx), ctx, {
    mode,
    fallbackReason: mode === "rule_fallback" ? "no_key" : undefined,
    promptVersion: mode === "ai" ? "planner-v1" : null,
    now: NOW,
  });
};
const mockFetch = (status: number, body: unknown) =>
  vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify(body), { status }));

describe("LivePlanner", () => {
  it("starts empty and makes NO request until the button is pressed", () => {
    const f = vi.spyOn(globalThis, "fetch");
    render(<LivePlanner audience="citizen" />);
    expect(screen.getByText(/No plan yet/)).toBeTruthy();
    expect(f).not.toHaveBeenCalled();
  });
  it("renders a rule-based fallback honestly (not AI-generated), evidence, limitations and human-authorization notice", async () => {
    mockFetch(200, { output: output("rule_fallback") });
    render(<LivePlanner audience="citizen" />);
    fireEvent.click(screen.getByRole("button", { name: /Generate plan/ }));
    await waitFor(() => expect(screen.getAllByText(/Rule-based fallback/).length).toBeGreaterThan(0));
    expect(screen.getAllByText(/not AI-generated/i).length).toBeGreaterThan(0);
    expect(screen.getByText("Evidence")).toBeTruthy();
    expect(screen.getByText("Limitations")).toBeTruthy();
    expect(screen.getByText(/Advisory decision support/)).toBeTruthy();
    expect(screen.getByRole("button", { name: /Refresh plan/ })).toBeTruthy();
    expect(screen.queryByText(/confidence/i)).toBeNull(); // no fabricated confidence scores
  });
  it("labels provider-generated output as AI-generated only when the server says so", async () => {
    mockFetch(200, { output: output("ai") });
    render(<LivePlanner audience="citizen" />);
    fireEvent.click(screen.getByRole("button", { name: /Generate plan/ }));
    await waitFor(() => expect(screen.getByText("AI-generated")).toBeTruthy());
  });
  it.each([
    [403, /Not authorized/],
    [429, /Too many requests/],
    [500, /Planner unavailable/],
  ])("shows a safe error state for HTTP %i", async (status, re) => {
    mockFetch(status, { error: { code: "X", message: "internal detail" } });
    render(<LivePlanner audience="citizen" />);
    fireEvent.click(screen.getByRole("button", { name: /Generate plan/ }));
    await waitFor(() => expect(screen.getByText(re)).toBeTruthy());
    expect(screen.queryByText(/internal detail/)).toBeNull();
  });
  it("rejects a response that fails the client contract check", async () => {
    mockFetch(200, { output: { nonsense: true } });
    render(<LivePlanner audience="citizen" />);
    fireEvent.click(screen.getByRole("button", { name: /Generate plan/ }));
    await waitFor(() => expect(screen.getByText(/Invalid response/)).toBeTruthy());
  });
  it("offline: no request, clear message, no stale plan shown", async () => {
    const f = vi.spyOn(globalThis, "fetch");
    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    render(<LivePlanner audience="citizen" />);
    fireEvent.click(screen.getByRole("button", { name: /Generate plan/ }));
    await waitFor(() => expect(screen.getByText(/You are offline/)).toBeTruthy());
    expect(f).not.toHaveBeenCalled();
  });
});
