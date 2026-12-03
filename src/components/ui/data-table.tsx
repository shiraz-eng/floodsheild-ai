"use client";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";
import { cn } from "@/lib/utilities/cn";
import { Button, Input, Select } from "@/components/ui/core";
import { EmptyState } from "@/components/feedback/states";

export interface Column<T> {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  sort?: (row: T) => string | number;
  className?: string;
  hideOnMobile?: boolean;
}
export interface FilterDef<T> {
  key: string;
  label: string;
  options: { value: string; label: string }[];
  test: (row: T, value: string) => boolean;
}

/** Accessible table with search, filters, sortable headers (aria-sort), pagination. Horizontally scrolls inside its own container only. */
export function DataTable<T>({
  rows,
  columns,
  rowKey,
  searchText,
  searchLabel = "Search",
  filters = [],
  pageSize = 8,
  caption,
  emptyTitle = "No matching records",
  onRowClick,
  toolbar,
}: {
  rows: T[];
  columns: Column<T>[];
  rowKey: (r: T) => string;
  searchText?: (r: T) => string;
  searchLabel?: string;
  filters?: FilterDef<T>[];
  pageSize?: number;
  caption: string;
  emptyTitle?: string;
  onRowClick?: (r: T) => void;
  toolbar?: ReactNode;
}) {
  const [q, setQ] = useState("");
  const [fv, setFv] = useState<Record<string, string>>({});
  const [sort, setSort] = useState<{ key: string; dir: "asc" | "desc" } | null>(null);
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    let out = rows;
    if (q.trim() && searchText) out = out.filter((r) => searchText(r).toLowerCase().includes(q.trim().toLowerCase()));
    for (const f of filters) if (fv[f.key] && fv[f.key] !== "all") out = out.filter((r) => f.test(r, fv[f.key]));
    if (sort) {
      const col = columns.find((c) => c.key === sort.key);
      if (col?.sort)
        out = [...out].sort(
          (a, b) => (col.sort!(a) > col.sort!(b) ? 1 : col.sort!(a) < col.sort!(b) ? -1 : 0) * (sort.dir === "asc" ? 1 : -1),
        );
    }
    return out;
  }, [rows, q, fv, sort, columns, filters, searchText]);

  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const cur = Math.min(page, pages - 1);
  const slice = filtered.slice(cur * pageSize, cur * pageSize + pageSize);
  const toggleSort = (key: string) =>
    setSort((s) => (s?.key === key ? (s.dir === "asc" ? { key, dir: "desc" } : null) : { key, dir: "asc" }));

  return (
    <div>
      <div className="flex flex-wrap items-end gap-3 border-b border-fs-border p-3">
        {searchText && (
          <label className="relative min-w-52 flex-1">
            <span className="sr-only">{searchLabel}</span>
            <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-fs-muted" />
            <Input
              type="search"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(0);
              }}
              placeholder={`${searchLabel}…`}
              className="pl-9"
            />
          </label>
        )}
        {filters.map((f) => (
          <label key={f.key} className="text-xs font-medium text-fs-muted">
            <span className="mb-1 block">{f.label}</span>
            <Select
              value={fv[f.key] ?? "all"}
              onChange={(e) => {
                setFv({ ...fv, [f.key]: e.target.value });
                setPage(0);
              }}
              className="min-w-36"
            >
              <option value="all">All</option>
              {f.options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </label>
        ))}
        {toolbar}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[34rem] text-left text-sm">
          <caption className="sr-only">{caption}</caption>
          <thead className="bg-fs-bg text-xs uppercase tracking-wide text-fs-muted">
            <tr>
              {columns.map((c) => (
                <th
                  key={c.key}
                  scope="col"
                  aria-sort={sort?.key === c.key ? (sort.dir === "asc" ? "ascending" : "descending") : c.sort ? "none" : undefined}
                  className={cn("px-4 py-2 font-semibold", c.hideOnMobile && "hidden md:table-cell", c.className)}
                >
                  {c.sort ? (
                    <button
                      type="button"
                      onClick={() => toggleSort(c.key)}
                      className="inline-flex min-h-8 items-center gap-1 uppercase tracking-wide"
                    >
                      {c.header}
                      {sort?.key === c.key &&
                        (sort.dir === "asc" ? <ArrowUp aria-hidden className="size-3" /> : <ArrowDown aria-hidden className="size-3" />)}
                    </button>
                  ) : (
                    c.header
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-fs-border">
            {slice.map((r) => (
              <tr
                key={rowKey(r)}
                className={cn("hover:bg-fs-bg/70", onRowClick && "cursor-pointer")}
                onClick={onRowClick ? () => onRowClick(r) : undefined}
              >
                {columns.map((c) => (
                  <td key={c.key} className={cn("px-4 py-3 align-middle", c.hideOnMobile && "hidden md:table-cell", c.className)}>
                    {c.cell(r)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {slice.length === 0 && <EmptyState title={emptyTitle} body="Try clearing the search or filters." />}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-fs-border px-4 py-2 text-xs text-fs-muted">
        <span aria-live="polite">
          {filtered.length === 0
            ? "0 results"
            : `${cur * pageSize + 1}–${Math.min(filtered.length, cur * pageSize + pageSize)} of ${filtered.length}`}
        </span>
        <nav aria-label={`${caption} pagination`} className="flex items-center gap-1">
          <Button
            variant="secondary"
            className="min-h-9 px-2"
            disabled={cur === 0}
            onClick={() => setPage(cur - 1)}
            aria-label="Previous page"
          >
            <ChevronLeft aria-hidden className="size-4" />
          </Button>
          <span className="px-2">
            Page {cur + 1} of {pages}
          </span>
          <Button
            variant="secondary"
            className="min-h-9 px-2"
            disabled={cur >= pages - 1}
            onClick={() => setPage(cur + 1)}
            aria-label="Next page"
          >
            <ChevronRight aria-hidden className="size-4" />
          </Button>
        </nav>
      </div>
    </div>
  );
}
