// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Banner, EmptyState, ErrorState, SimulatedMark, Skeleton, SYNC_LABEL, SyncBadge } from "@/components/feedback/states";
import { DataTable, type Column } from "@/components/ui/data-table";
import { Button, Field, Input, SeverityTag, StatusTag, Tag } from "@/components/ui/core";
import { AvailabilityTag, CapacityBar, availability } from "@/components/shared/domain";
import { scenario } from "@/data/demo/scenario";

afterEach(cleanup);

describe("status indicators are never color-only", () => {
  it("StatusTag renders readable text and an icon for each status", () => {
    const { container } = render(<StatusTag status="under_review" />);
    expect(screen.getByText("In review")).toBeTruthy();
    expect(container.querySelector("svg")).toBeTruthy();
  });
  it("SeverityTag labels critical/warning/low with text", () => {
    render(
      <>
        <SeverityTag level="critical" />
        <SeverityTag level="warning" />
        <SeverityTag level="low" />
      </>,
    );
    for (const t of ["Critical", "Warning", "Low"]) expect(screen.getByText(t)).toBeTruthy();
  });
  it("Tag can render without an icon", () => {
    const { container } = render(<Tag icon={false}>Plain</Tag>);
    expect(container.querySelector("svg")).toBeNull();
  });
});

describe("report lifecycle badge", () => {
  it("shows 'Saved on device' (not 'Received') for a saved item", () => {
    render(<SyncBadge state="saved" />);
    expect(screen.getByText("Saved on device")).toBeTruthy();
    expect(screen.queryByText(/received/i)).toBeNull();
  });
  it("labels every state from the shared label table", () => {
    for (const s of Object.keys(SYNC_LABEL) as (keyof typeof SYNC_LABEL)[]) {
      const { unmount } = render(<SyncBadge state={s} />);
      expect(screen.getByText(SYNC_LABEL[s].label)).toBeTruthy();
      unmount();
    }
  });
});

describe("feedback states", () => {
  it("Banner exposes a status role only when live", () => {
    render(
      <Banner tone="info" title="Heads up" live>
        Details
      </Banner>,
    );
    expect(screen.getByRole("status").textContent).toContain("Heads up");
  });
  it("EmptyState shows title and body", () => {
    render(<EmptyState title="Nothing here" body="Try again later" />);
    expect(screen.getByText("Nothing here")).toBeTruthy();
    expect(screen.getByText("Try again later")).toBeTruthy();
  });
  it("ErrorState is an alert and wires the retry callback", () => {
    const retry = vi.fn();
    render(<ErrorState title="Broken" onRetry={retry} />);
    expect(screen.getByRole("alert").textContent).toContain("Broken");
    fireEvent.click(screen.getByRole("button", { name: /try again/i }));
    expect(retry).toHaveBeenCalledOnce();
  });
  it("Skeleton is hidden from assistive tech; SimulatedMark states the data is simulated", () => {
    const { container } = render(
      <>
        <Skeleton className="h-4" />
        <SimulatedMark />
      </>,
    );
    expect(container.querySelector("[aria-hidden='true']")).toBeTruthy();
    expect(screen.getByText("Simulated data")).toBeTruthy();
  });
});

describe("Field accessibility", () => {
  it("associates label, hint and error with the control", () => {
    render(
      <Field label="Location" required hint="Street or landmark" error="Too short">
        {(p) => <Input {...p} />}
      </Field>,
    );
    const input = screen.getByLabelText(/Location/);
    expect(input.getAttribute("aria-invalid")).toBe("true");
    const desc = input.getAttribute("aria-describedby") ?? "";
    expect(desc.split(" ")).toHaveLength(2);
    expect(screen.getByRole("alert").textContent).toBe("Too short");
    expect(screen.getByText("(required)")).toBeTruthy();
  });
  it("Button defaults to type=button so it never submits a form by accident", () => {
    render(<Button>Go</Button>);
    expect(screen.getByRole("button", { name: "Go" }).getAttribute("type")).toBe("button");
  });
});

describe("shelter availability claims (TS-6)", () => {
  const verifiedFresh = scenario.shelters.find((s) => s.id === "SH-1")!;
  const unverified = scenario.shelters.find((s) => s.id === "SH-5")!;
  it("claims space only for verified AND fresh shelters", () => {
    expect(availability(verifiedFresh).label).toBe("Space reported");
    expect(availability(unverified).label).toBe("Availability not verified");
    expect(availability({ ...verifiedFresh, updatedAt: "2026-12-01T01:00:00Z" }).label).toMatch(/unconfirmed/);
  });
  it("renders tags and a labeled capacity bar", () => {
    render(
      <>
        <AvailabilityTag s={verifiedFresh} />
        <CapacityBar shelter={verifiedFresh} />
      </>,
    );
    expect(screen.getByText("Space reported")).toBeTruthy();
    expect(screen.getByRole("img", { name: "60 percent occupied" })).toBeTruthy();
  });
});

interface Row {
  id: string;
  name: string;
  n: number;
}
const rows: Row[] = Array.from({ length: 12 }, (_, i) => ({ id: `r${i}`, name: i % 2 ? `Bravo ${i}` : `Alpha ${i}`, n: i }));
const cols: Column<Row>[] = [
  { key: "name", header: "Name", sort: (r) => r.name, cell: (r) => r.name },
  { key: "n", header: "Number", sort: (r) => r.n, cell: (r) => r.n },
];

describe("DataTable", () => {
  const table = (extra = {}) => (
    <DataTable rows={rows} columns={cols} rowKey={(r) => r.id} caption="Test rows" searchText={(r) => r.name} pageSize={5} {...extra} />
  );
  it("paginates and reports the range", () => {
    render(table());
    expect(within(screen.getByRole("table")).getAllByRole("row")).toHaveLength(6); // header + 5
    expect(screen.getByText("1–5 of 12")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Next page" }));
    expect(screen.getByText("6–10 of 12")).toBeTruthy();
  });
  it("filters by search text and shows an empty state with no match", () => {
    render(table());
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "Bravo" } });
    expect(screen.getByText("1–5 of 6")).toBeTruthy();
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "zzz" } });
    expect(screen.getByText("No matching records")).toBeTruthy();
    expect(screen.getByText("0 results")).toBeTruthy();
  });
  it("sorts with aria-sort feedback, toggling asc -> desc", () => {
    render(table());
    const header = screen.getByRole("columnheader", { name: /Number/ });
    expect(header.getAttribute("aria-sort")).toBe("none");
    fireEvent.click(within(header).getByRole("button"));
    expect(header.getAttribute("aria-sort")).toBe("ascending");
    fireEvent.click(within(header).getByRole("button"));
    expect(header.getAttribute("aria-sort")).toBe("descending");
    const firstCell = within(screen.getAllByRole("row")[1]).getAllByRole("cell")[1];
    expect(firstCell.textContent).toBe("11");
  });
  it("applies select filters", () => {
    render(
      table({
        filters: [{ key: "parity", label: "Parity", options: [{ value: "even", label: "Even" }], test: (r: Row) => r.n % 2 === 0 }],
      }),
    );
    fireEvent.change(screen.getByLabelText("Parity"), { target: { value: "even" } });
    expect(screen.getByText("1–5 of 6")).toBeTruthy();
  });
});
