import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SYNC_LABEL } from "@/components/feedback/states";
import { SYNC_ORDER, SYNC_STATE_LABEL, type SyncState } from "@/features/offline/types";

describe("report lifecycle labels (OF-1, OF-2)", () => {
  it("defines the required order", () => {
    expect(SYNC_ORDER).toEqual(["saved", "pending", "received", "verified"]);
  });
  it("only server-confirmed states may say Received or Verified", () => {
    for (const s of Object.keys(SYNC_STATE_LABEL) as SyncState[]) {
      const text = `${SYNC_STATE_LABEL[s]}`;
      if (!["received", "verified"].includes(s)) expect(text, s).not.toMatch(/received|verified/i);
    }
    for (const s of ["saved", "pending", "failed", "conflict"] as const)
      expect(
        `${SYNC_LABEL[s].label} ${SYNC_LABEL[s].hint}`.replace(
          /not received|has not been received|is not received|Nothing was received/gi,
          "",
        ),
      ).not.toMatch(/\breceived\b/i);
  });
  it("UI labels match the domain labels for the four lifecycle states", () => {
    expect(SYNC_LABEL.saved.label).toBe("Saved on device");
    expect(SYNC_LABEL.pending.label).toBe("Pending synchronization");
    expect(SYNC_LABEL.received.label).toBe("Received by server");
    expect(SYNC_LABEL.verified.label).toBe("Verified");
  });
});

describe("demo store: simulated sync never reports receipt early", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.resetModules();
  });
  afterEach(() => vi.useRealTimers());

  const input = {
    kind: "help" as const,
    category: "Rescue assistance",
    areaId: "a-riverside",
    location: "Elm Street",
    description: "Water entering the house.",
    people: 2,
  };

  it("offline submit stays 'saved' and creates no server record until reconnect + acknowledgment", async () => {
    const store = await import("@/data/demo/store");
    store.setConnectivity("offline");
    const key = store.submitReport(input);
    await vi.advanceTimersByTimeAsync(5000);
    const { outbox, requests } = readState(store);
    expect(outbox.find((o) => o.id === key)?.state).toBe("saved");
    expect(requests.some((r) => r.description === input.description)).toBe(false);

    store.setConnectivity("online"); // triggers sync: pending, not yet received
    expect(readState(store).outbox.find((o) => o.id === key)?.state).toBe("pending");
    expect(readState(store).requests.some((r) => r.description === input.description)).toBe(false);

    await vi.advanceTimersByTimeAsync(1000); // simulated server acknowledgment
    const after = readState(store);
    expect(after.outbox.find((o) => o.id === key)?.state).toBe("received");
    expect(after.requests.some((r) => r.description === input.description)).toBe(true);
  });

  it("a simulated server error leaves the item failed with no server record", async () => {
    const store = await import("@/data/demo/store");
    store.setSyncSim("error");
    const key = store.submitReport(input);
    await vi.advanceTimersByTimeAsync(1000);
    const s = readState(store);
    expect(s.outbox.find((o) => o.id === key)?.state).toBe("failed");
    expect(s.requests.some((r) => r.description === input.description)).toBe(false);
  });
});

function readState(store: typeof import("@/data/demo/store")) {
  const s = store.getProtoState();
  return { outbox: s.outbox, requests: s.data.requests };
}
