import Image from "next/image";

/** Browser-style frame around a real screenshot of the simulated demo. Decorative chrome only; the label names the portal. */
export function BrowserFrame({
  src,
  alt,
  width,
  height,
  label,
  sizes,
  priority = false,
  className = "",
}: {
  src: string;
  alt: string;
  width: number;
  height: number;
  label: string;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  return (
    <div className={`overflow-hidden rounded-fs-lg border border-fs-border bg-white shadow-2xl shadow-blue-900/15 ${className}`}>
      <div aria-hidden className="flex items-center gap-1.5 border-b border-fs-border bg-slate-100 px-3 py-2">
        <span className="size-2.5 rounded-full bg-red-300" />
        <span className="size-2.5 rounded-full bg-amber-300" />
        <span className="size-2.5 rounded-full bg-green-300" />
        <span className="ml-3 truncate rounded-full bg-white px-3 py-0.5 text-[11px] text-fs-muted">{label}</span>
      </div>
      <Image src={src} alt={alt} width={width} height={height} sizes={sizes} priority={priority} className="h-auto w-full" />
    </div>
  );
}
