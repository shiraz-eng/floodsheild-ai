import { BookOpen } from "lucide-react";
import type { Metadata } from "next";
import { PublicFooter } from "@/components/landing/public-footer";
import { PublicHeader } from "@/components/landing/public-header";
import { PostCard } from "@/components/research/post-card";
import { POSTS } from "@/content/research";

export const metadata: Metadata = {
  title: "Research",
  description:
    "Source-verified research notes behind FloodShield AI: Pakistan's flood years, existing tools, AI guardrails, method and limits.",
};

export default function ResearchIndex() {
  return (
    <div className="flex flex-1 flex-col bg-white">
      <PublicHeader />
      <main className="flex-1">
        <section className="bg-gradient-to-b from-sky-50 via-white to-white">
          <div className="mx-auto w-full max-w-6xl px-4 py-12">
            <p className="inline-flex items-center gap-2 rounded-full bg-fs-info-bg px-3 py-1 text-xs font-semibold text-fs-action">
              <BookOpen aria-hidden className="size-4" /> Research notes
            </p>
            <h1 className="mt-4 text-4xl font-bold tracking-tight text-fs-navy">Research behind FloodShield AI</h1>
            <p className="mt-3 max-w-2xl text-base text-fs-text">
              What official sources report about Pakistan&apos;s floods, what tools already exist, and how we bound the AI. Each note names
              its sources and its limits.
            </p>
            <p role="note" className="mt-5 max-w-2xl rounded-fs-md border border-fs-input bg-fs-surface p-3 text-sm text-fs-text">
              A targeted, source-verified review, not a systematic or peer-reviewed one. Figures are as the cited pages stated them on 2 Dec
              2026, so check the source before relying on a number. These notes are not an official warning source.
            </p>
          </div>
        </section>
        <section aria-labelledby="all-posts" className="border-t border-fs-border">
          <div className="mx-auto w-full max-w-6xl px-4 py-12">
            <h2 id="all-posts" className="text-2xl font-bold text-fs-navy">
              All notes
            </h2>
            <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {POSTS.map((p, i) => (
                <li key={p.slug}>
                  <PostCard post={p} priority={i < 3} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
