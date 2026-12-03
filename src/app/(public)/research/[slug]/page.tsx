import { ArrowLeft, ArrowRight, ExternalLink } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PublicFooter } from "@/components/landing/public-footer";
import { PublicHeader } from "@/components/landing/public-header";
import { PostBody } from "@/components/research/post-body";
import { formatDate, POSTS, POSTS_BY_SLUG, readingMinutes, SOURCES, type ResearchPost } from "@/content/research";

type Params = Promise<{ slug: string }>;

export function generateStaticParams() {
  return POSTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const post = POSTS_BY_SLUG[slug];
  return post ? { title: post.title, description: post.summary } : {};
}

// The slug is resolved before any markup streams so an unknown note returns a real 404 status, not a 200 with a fallback.
export default async function ResearchPostPage({ params }: { params: Params }) {
  const { slug } = await params;
  const post = POSTS_BY_SLUG[slug];
  if (!post) notFound();
  return (
    <div className="flex flex-1 flex-col bg-white">
      <PublicHeader />
      <PostContent post={post} />
      <PublicFooter />
    </div>
  );
}

function PostContent({ post }: { post: ResearchPost }) {
  const index = POSTS.findIndex((p) => p.slug === post.slug);
  const prev = index > 0 ? POSTS[index - 1] : undefined;
  const next = index < POSTS.length - 1 ? POSTS[index + 1] : undefined;

  return (
    <main className="flex-1">
      <article className="mx-auto w-full max-w-3xl px-4 py-10">
        <Link href="/research" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-fs-action hover:underline">
          <ArrowLeft aria-hidden className="size-4" /> All research notes
        </Link>
        <header className="mt-2">
          <span className="text-xs font-semibold tracking-wide text-fs-action uppercase">{post.category}</span>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-fs-navy sm:text-4xl">{post.title}</h1>
          <p className="mt-3 text-lg text-fs-text">{post.summary}</p>
          <p className="mt-3 text-sm text-fs-muted">
            FloodShield AI research notes · sources read {formatDate(post.sourcesRead)} · {readingMinutes(post)} min read
          </p>
        </header>
        <PostBody blocks={post.blocks} />

        <section aria-labelledby="sources" className="mt-12 border-t border-fs-border pt-6">
          <h2 id="sources" className="text-lg font-semibold text-fs-navy">
            Sources
          </h2>
          <ol className="mt-3 space-y-3 text-sm text-fs-text">
            {post.sources.map((id) => {
              const s = SOURCES[id];
              return (
                <li key={id} id={id} className="flex gap-3">
                  <span className="mt-0.5 shrink-0 rounded bg-fs-surface px-1.5 py-0.5 text-xs font-semibold text-fs-muted">{id}</span>
                  <span>
                    {s.citation}{" "}
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-fs-action underline-offset-2 hover:underline"
                    >
                      Open source <ExternalLink aria-hidden className="size-3.5" />
                    </a>
                    {s.note ? <span className="mt-1 block text-xs text-fs-muted">{s.note}</span> : null}
                  </span>
                </li>
              );
            })}
          </ol>
          <p className="mt-4 text-xs text-fs-muted">
            Source IDs match the project&apos;s evidence register. Links open external sites that FloodShield AI does not control.
          </p>
        </section>

        <nav aria-label="More research notes" className="mt-10 grid gap-3 sm:grid-cols-2">
          {prev ? (
            <Link href={`/research/${prev.slug}`} className="rounded-fs-lg border border-fs-border p-4 hover:border-fs-action">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-fs-muted">
                <ArrowLeft aria-hidden className="size-3.5" /> Previous
              </span>
              <span className="mt-1 block text-sm font-semibold text-fs-navy">{prev.title}</span>
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link
              href={`/research/${next.slug}`}
              className="rounded-fs-lg border border-fs-border p-4 text-left hover:border-fs-action sm:text-right"
            >
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-fs-muted">
                Next <ArrowRight aria-hidden className="size-3.5" />
              </span>
              <span className="mt-1 block text-sm font-semibold text-fs-navy">{next.title}</span>
            </Link>
          ) : null}
        </nav>
      </article>
    </main>
  );
}
