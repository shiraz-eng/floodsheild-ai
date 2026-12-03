import { Info, TriangleAlert } from "lucide-react";
import Image from "next/image";
import type { Block } from "@/content/research";

/** Renders the typed blocks of a research post. Server component; no user input is rendered, so no HTML is injected. */
export function PostBody({ blocks }: { blocks: Block[] }) {
  return (
    <div>
      {blocks.map((b, i) => {
        switch (b.type) {
          case "h2":
            return (
              <h2 key={i} className="mt-10 text-xl font-semibold text-fs-navy">
                {b.text}
              </h2>
            );
          case "p":
            return (
              <p key={i} className="mt-4 text-base leading-7 text-fs-text">
                {b.text}
              </p>
            );
          case "ul":
            return (
              <ul key={i} className="mt-4 list-disc space-y-2 pl-6 text-base leading-7 text-fs-text">
                {b.items.map((it) => (
                  <li key={it}>{it}</li>
                ))}
              </ul>
            );
          case "stats":
            return (
              <dl key={i} className="mt-6 grid gap-3 sm:grid-cols-3">
                {b.items.map((s) => (
                  <div key={s.label} className="rounded-fs-lg border border-fs-border bg-fs-info-bg p-4">
                    <dt className="text-2xl font-bold text-fs-action">{s.value}</dt>
                    <dd className="mt-1 text-sm text-fs-text">{s.label}</dd>
                  </div>
                ))}
              </dl>
            );
          case "callout": {
            const caution = b.tone === "caution";
            const Icon = caution ? TriangleAlert : Info;
            return (
              <aside
                key={i}
                role="note"
                className={`mt-6 flex gap-3 rounded-fs-lg border p-4 ${
                  caution ? "border-fs-warning/40 bg-fs-warning-bg" : "border-fs-info/40 bg-fs-info-bg"
                }`}
              >
                <Icon aria-hidden className={`mt-0.5 size-5 shrink-0 ${caution ? "text-fs-warning" : "text-fs-info"}`} />
                <div>
                  <p className="text-sm font-semibold text-fs-navy">{b.title}</p>
                  <p className="mt-1 text-sm leading-6 text-fs-text">{b.text}</p>
                </div>
              </aside>
            );
          }
          case "table":
            return (
              <div key={i} className="mt-6 overflow-x-auto rounded-fs-lg border border-fs-border">
                <table className="w-full min-w-[34rem] text-left text-sm">
                  <caption className="border-b border-fs-border bg-fs-surface px-4 py-2 text-left text-xs text-fs-muted">
                    {b.caption}
                  </caption>
                  <thead className="bg-fs-surface text-xs tracking-wide text-fs-muted uppercase">
                    <tr>
                      {b.head.map((h) => (
                        <th key={h} scope="col" className="px-4 py-2 font-semibold">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-fs-border">
                    {b.rows.map((r) => (
                      <tr key={r[0]} className="align-top">
                        {r.map((c, ci) =>
                          ci === 0 ? (
                            <th key={ci} scope="row" className="px-4 py-3 font-semibold text-fs-navy">
                              {c}
                            </th>
                          ) : (
                            <td key={ci} className="px-4 py-3 text-fs-text">
                              {c}
                            </td>
                          ),
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case "figure":
            return (
              <figure key={i} className="mt-6 overflow-hidden rounded-fs-lg border border-fs-border bg-white">
                <Image
                  src={b.src}
                  alt={b.alt}
                  width={b.width}
                  height={b.height}
                  sizes="(min-width: 768px) 720px, 92vw"
                  className="h-auto w-full"
                />
                <figcaption className="border-t border-fs-border px-4 py-3 text-xs text-fs-muted">{b.caption}</figcaption>
              </figure>
            );
        }
      })}
    </div>
  );
}
