import { ArrowRight, ChartColumn, CloudRain, FlaskConical, Landmark, Layers, Sparkles, type LucideIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { formatDate, readingMinutes, type ResearchPost } from "@/content/research";

const CATEGORY_ICON: Record<ResearchPost["category"], LucideIcon> = {
  Impact: ChartColumn,
  Climate: CloudRain,
  Institutions: Landmark,
  "Existing tools": Layers,
  AI: Sparkles,
  Method: FlaskConical,
};

/** Card for a research post. The cover is the post's first figure when it has one, otherwise a category-icon tile. */
export function PostCard({ post, priority = false }: { post: ResearchPost; priority?: boolean }) {
  const cover = post.blocks.find((b) => b.type === "figure");
  const Icon = CATEGORY_ICON[post.category];
  return (
    <Link
      href={`/research/${post.slug}`}
      className="group flex h-full flex-col overflow-hidden rounded-fs-lg border border-fs-border bg-white hover:border-fs-action hover:shadow-md"
    >
      {cover && cover.type === "figure" ? (
        <Image
          src={cover.src}
          alt=""
          width={cover.width}
          height={cover.height}
          sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 92vw"
          priority={priority}
          className="aspect-video w-full border-b border-fs-border object-cover object-top"
        />
      ) : (
        <div
          aria-hidden
          className="flex aspect-video w-full items-center justify-center border-b border-fs-border bg-gradient-to-br from-sky-100 via-blue-50 to-white"
        >
          <Icon className="size-12 text-fs-action/70" />
        </div>
      )}
      <div className="flex flex-1 flex-col p-5">
        <span className="text-xs font-semibold tracking-wide text-fs-action uppercase">{post.category}</span>
        <h3 className="mt-1 text-lg font-semibold text-fs-navy">{post.title}</h3>
        <p className="mt-2 flex-1 text-sm text-fs-muted">{post.summary}</p>
        <p className="mt-4 flex items-center justify-between text-xs text-fs-muted">
          <span>
            {readingMinutes(post)} min read · sources read {formatDate(post.sourcesRead)}
          </span>
          <span className="inline-flex items-center gap-1 text-sm font-semibold text-fs-action">
            Read <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </p>
      </div>
    </Link>
  );
}
