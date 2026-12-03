import {
  ArrowRight,
  Bell,
  Building2,
  ClipboardCheck,
  HandHeart,
  Landmark,
  LifeBuoy,
  Map as MapIcon,
  ShieldCheck,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { BrowserFrame } from "@/components/landing/browser-frame";
import { HeroShowcase } from "@/components/landing/hero-showcase";
import { PublicFooter } from "@/components/landing/public-footer";
import { PublicHeader } from "@/components/landing/public-header";
import { PostCard } from "@/components/research/post-card";
import { LANDING_POST_SLUGS, POSTS_BY_SLUG } from "@/content/research";
import { getSession } from "@/lib/auth/session";
import { isDemoMode, isSupabaseConfigured } from "@/lib/config/env";
import { PORTAL_INFO, PORTALS, type Portal } from "@/lib/routes";
import { ROLE_INFO } from "@/lib/roles";

const PORTAL_ICON = { citizen: Building2, government: Landmark, rescue: LifeBuoy, donor: HandHeart } as const;

// Demo mode shows synthetic portals (rescue and donor are deferred shells). Real mode runs all four portals against the
// configured backend with server-side authorization, so the wording differs by mode.
const PORTAL_BLURB_DEMO: Record<Portal, string> = {
  citizen: "Alerts, flood map, help requests, shelters, planner and recovery information.",
  government: "Command center, report verification, rescue coordination, resources, analytics and audit.",
  rescue: "Deferred in demo mode: assignments, shelter capacity, recovery assessment.",
  donor: "Deferred in demo mode: verified needs and pledges.",
};
const PORTAL_BLURB_REAL: Record<Portal, string> = {
  citizen: "Alerts, flood map, help requests, shelters, planner and recovery information.",
  government: "Verify reports, assign responders, publish alerts, manage resources. Requires an approved account.",
  rescue: "Accept assignments, report progress and manage shelter capacity. Requires an approved account.",
  donor: "See verified needs and make pledges. A pledge is a commitment, not a payment.",
};

const FEATURES: { Icon: LucideIcon; title: string; text: string }[] = [
  {
    Icon: Bell,
    title: "Alerts kept distinct",
    text: "Official warnings, AI guidance and citizen reports are separate content classes, each with source, time and verification status.",
  },
  {
    Icon: LifeBuoy,
    title: "Help requests",
    text: "Citizens ask for help. A request is shown as received only after the server confirms it.",
  },
  {
    Icon: ClipboardCheck,
    title: "Verification and dispatch",
    text: "Staff verify reports and assign responders. Dispatch always needs a named human authorization.",
  },
  {
    Icon: MapIcon,
    title: "Maps and shelters",
    text: "A map workspace and shelter finder. Flood zones and shelters in the scenario are simulated and labelled.",
  },
  {
    Icon: Sparkles,
    title: "AI Flood Action Planner",
    text: "Advisory guidance with evidence, uncertainty and a human-review flag. It cannot take actions, and a labelled rules fallback runs if the AI is unavailable.",
  },
  {
    Icon: ShieldCheck,
    title: "Role-based access",
    text: "Permissions are enforced on the server and in the database, not in the browser.",
  },
];

// Real screenshots of the demo-mode app (simulated "Riverbend" scenario); the on-screen banners and labels stay visible.
const PREVIEWS = [
  {
    src: "/landing/flood-map.webp",
    width: 1000,
    height: 562,
    label: "Citizen Portal · Flood Map",
    alt: "Screenshot of the Citizen Portal flood map: real Pakistan boundaries with simulated shelters and a searchable list of verified shelters.",
    title: "Flood map and shelters on real boundaries",
    text: "Province and district boundaries are real. Shelters and flood zones are synthetic and labelled, and only verified shelters are shown to the public.",
  },
  {
    src: "/landing/planner.webp",
    width: 1000,
    height: 729,
    label: "Citizen Portal · AI Flood Action Planner",
    alt: "Screenshot of the AI Flood Action Planner showing advisory guidance with confidence levels, source references, uncertainty notes and a human review required flag.",
    title: "Advisory AI with its evidence showing",
    text: "Guidance cites its sources, states its uncertainty and carries a human-review flag. It is never an official alert and cannot take action.",
  },
  {
    src: "/landing/shelters.webp",
    width: 1000,
    height: 562,
    label: "Citizen Portal · Shelter Finder",
    alt: "Screenshot of the Shelter Finder listing verified shelters with reported occupancy, last-updated times and accessibility information.",
    title: "Shelter capacity, with its age",
    text: "Occupancy is shown as last reported with an update time, and a note to confirm before travelling, because availability can change.",
  },
] as const;

const TECH = [
  "Next.js 16",
  "React 19",
  "TypeScript",
  "Tailwind CSS",
  "Supabase Auth",
  "Postgres + RLS",
  "Leaflet + OpenStreetMap",
  "Zod",
  "Vitest",
  "Playwright",
];

export default function Home() {
  return (
    <Suspense fallback={<main className="flex-1 p-6 text-sm text-fs-muted">Loading…</main>}>
      <HomeContent />
    </Suspense>
  );
}

async function HomeContent() {
  // Convenience routing only: a signed-in user lands in their own portal. Each destination re-checks access on the server.
  const { user } = await getSession();
  if (user) {
    if (user.access === "pending") redirect("/account/pending");
    redirect(user.role ? `/${ROLE_INFO[user.role].path}` : "/account");
  }
  const demo = isDemoMode();
  const configured = isSupabaseConfigured();
  const blurb = demo ? PORTAL_BLURB_DEMO : PORTAL_BLURB_REAL;

  return (
    <div className="flex flex-1 flex-col bg-white">
      <PublicHeader />
      <main className="flex-1">
        <section className="overflow-x-clip bg-gradient-to-b from-sky-50 via-white to-white">
          <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-12 lg:grid-cols-2 lg:py-20">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full bg-fs-info-bg px-3 py-1 text-xs font-semibold text-fs-action">
                <ShieldCheck aria-hidden className="size-4" /> Flood response coordination prototype
              </p>
              <h1 className="mt-4 text-4xl font-bold tracking-tight text-fs-navy sm:text-5xl">
                FloodShield AI
                <span className="mt-2 block text-2xl font-semibold text-fs-action sm:text-3xl">
                  One place for citizens, officials, responders and donors.
                </span>
              </h1>
              <p className="mt-5 max-w-xl text-base text-fs-text">
                Report a need, verify it, coordinate the response and track recovery, with official warnings, AI guidance and citizen
                reports always kept apart, and a human deciding every dispatch.
              </p>
              <p className="mt-2 text-sm font-medium text-fs-muted">Predict. Prevent. Protect. Rescue. Recover.</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <Link
                  href="/register"
                  className="inline-flex min-h-11 items-center gap-2 rounded-fs-md bg-fs-action px-5 text-sm font-semibold text-white hover:bg-fs-action-hover"
                >
                  Get Started <ArrowRight aria-hidden className="size-4" />
                </Link>
                <Link
                  href="/login"
                  className="inline-flex min-h-11 items-center rounded-fs-md border border-fs-action px-5 text-sm font-semibold text-fs-action hover:bg-fs-info-bg"
                >
                  Sign In
                </Link>
                <Link
                  href="/#portals"
                  className="inline-flex min-h-11 items-center rounded-fs-md px-3 text-sm font-semibold text-fs-navy underline-offset-4 hover:underline"
                >
                  Explore the portals
                </Link>
              </div>
              <p role="note" className="mt-6 max-w-xl rounded-fs-md border border-fs-input bg-fs-surface p-3 text-sm text-fs-text">
                {demo
                  ? "Demo mode: every portal shows a fictional, simulated flood scenario in this browser. Nothing is live and no real people or data are involved."
                  : "Prototype. Sign in with an approved account to open your portal. No live flood feed or forecast is connected, and scenario data is simulated and labelled as such."}
                {!demo && !configured ? " The sign-in service is not configured in this environment, so sign-in is unavailable here." : ""}
              </p>
            </div>
            <HeroShowcase />
          </div>
        </section>

        <section id="features" className="scroll-mt-28 border-t border-fs-border bg-fs-surface">
          <div className="mx-auto w-full max-w-6xl px-4 py-14">
            <h2 className="text-2xl font-bold text-fs-navy">What it does</h2>
            <p className="mt-2 max-w-2xl text-sm text-fs-muted">
              A coordination workflow, not a forecast. Each capability below exists in the prototype today.
            </p>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(({ Icon, title, text }) => (
                <li key={title} className="rounded-fs-lg border border-fs-border bg-white p-5">
                  <span className="flex size-10 items-center justify-center rounded-fs-md bg-fs-info-bg text-fs-action">
                    <Icon aria-hidden className="size-5" />
                  </span>
                  <h3 className="mt-3 text-base font-semibold text-fs-navy">{title}</h3>
                  <p className="mt-1 text-sm text-fs-muted">{text}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="preview" className="scroll-mt-28">
          <div className="mx-auto w-full max-w-6xl px-4 py-14">
            <h2 className="text-2xl font-bold text-fs-navy">See it in action</h2>
            <p className="mt-2 max-w-2xl text-sm text-fs-muted">
              Real screenshots of the demo. Every figure on screen is part of a fictional, simulated scenario and says so.
            </p>
            <div className="mt-10 space-y-14">
              {PREVIEWS.map((p, i) => (
                <div key={p.src} className="grid items-center gap-6 lg:grid-cols-5 lg:gap-10">
                  <BrowserFrame
                    src={p.src}
                    alt={p.alt}
                    width={p.width}
                    height={p.height}
                    label={p.label}
                    sizes="(min-width: 1024px) 600px, 92vw"
                    className={`lg:col-span-3 ${i % 2 === 1 ? "lg:order-2" : ""}`}
                  />
                  <div className="lg:col-span-2">
                    <span className="text-xs font-semibold tracking-wide text-fs-action uppercase">0{i + 1}</span>
                    <h3 className="mt-1 text-xl font-semibold text-fs-navy">{p.title}</h3>
                    <p className="mt-2 text-sm text-fs-text">{p.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="portals" className="scroll-mt-28 border-t border-fs-border bg-fs-surface">
          <div className="mx-auto w-full max-w-6xl px-4 py-14">
            <h2 className="text-2xl font-bold text-fs-navy">Choose your portal</h2>
            <p className="mt-2 max-w-2xl text-sm text-fs-muted">
              {demo
                ? "Each portal opens the simulated scenario. There are no real permissions in demo mode."
                : "Each portal checks your account on the server. If you are not signed in you will be asked to sign in first."}
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {PORTALS.map((p) => {
                const I = PORTAL_ICON[p];
                return (
                  <Link
                    key={p}
                    href={`/${p}`}
                    className="group rounded-fs-lg border border-fs-border bg-white p-5 hover:border-fs-action hover:shadow-md"
                  >
                    <I aria-hidden className="size-7 text-fs-action" />
                    <h3 className="mt-3 text-base font-semibold text-fs-navy">
                      {PORTAL_INFO[p].label}
                      {demo && !PORTAL_INFO[p].implemented && <span className="ml-2 text-xs font-normal text-fs-muted">(deferred)</span>}
                    </h3>
                    <p className="mt-1 text-sm text-fs-muted">{blurb[p]}</p>
                    <span className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-fs-action">
                      Open <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-0.5" />
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        <section id="research" className="scroll-mt-28 border-t border-fs-border">
          <div className="mx-auto w-full max-w-6xl px-4 py-14">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold text-fs-navy">Research</h2>
                <p className="mt-2 max-w-2xl text-sm text-fs-muted">
                  Notes on the evidence behind the prototype. Every figure names its source, and every note states its limits.
                </p>
              </div>
              <Link
                href="/research"
                className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-fs-action hover:underline"
              >
                All research notes <ArrowRight aria-hidden className="size-4" />
              </Link>
            </div>
            <ul className="mt-8 grid gap-5 md:grid-cols-3">
              {LANDING_POST_SLUGS.map((slug) => (
                <li key={slug}>
                  <PostCard post={POSTS_BY_SLUG[slug]} />
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="technology" className="scroll-mt-28 border-t border-fs-border bg-fs-surface">
          <div className="mx-auto w-full max-w-6xl px-4 py-14">
            <h2 className="text-2xl font-bold text-fs-navy">Technology</h2>
            <p className="mt-2 max-w-2xl text-sm text-fs-muted">
              Approved stack only. The AI planner is provider-independent and advisory; the production AI provider and hosting are not yet
              decided.
            </p>
            <ul className="mt-6 flex flex-wrap gap-2">
              {TECH.map((t) => (
                <li key={t} className="rounded-full border border-fs-border bg-white px-3 py-1.5 text-sm font-medium text-fs-text">
                  {t}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="about" className="scroll-mt-28 border-t border-fs-border">
          <div className="mx-auto grid w-full max-w-6xl items-start gap-8 px-4 py-14 md:grid-cols-2">
            <div>
              <h2 className="text-2xl font-bold text-fs-navy">About this prototype</h2>
              <p className="mt-2 text-sm text-fs-text">
                FloodShield AI explores how a flood-response workflow could connect people who need help with the people who verify,
                coordinate and deliver it. It is built around Pakistan&apos;s repeated flood emergencies and is a working prototype, not a
                deployed service.
              </p>
              <figure className="mt-6 overflow-hidden rounded-fs-lg border border-fs-border bg-white">
                <Image
                  src="/landing/sindh-map.webp"
                  alt="Map of Pakistan with Sindh province highlighted in red."
                  width={900}
                  height={698}
                  sizes="(min-width: 768px) 560px, 92vw"
                  className="h-auto w-full"
                />
                <figcaption className="border-t border-fs-border px-4 py-3 text-xs text-fs-muted">
                  Sindh bore close to 70% of 2022 flood damages and losses (UNDP post-disaster needs assessment, Oct 2022). Boundaries:
                  OCHA/WFP via HDX (CC BY-IGO), simplified, display only.
                </figcaption>
              </figure>
            </div>
            <div className="rounded-fs-lg border border-fs-border bg-fs-surface p-5">
              <h3 className="text-base font-semibold text-fs-navy">Honest limits</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-fs-text">
                <li>Scenario data, flood zones and shelters are simulated and labelled.</li>
                <li>No live flood monitoring and no flood prediction. The planner makes no forecast.</li>
                <li>AI output is advisory; people authorize every dispatch.</li>
                <li>No government partnership or official endorsement is claimed.</li>
                <li>Offline support is planned but not built.</li>
                <li>The logo is a working mark, not an approved brand asset.</li>
              </ul>
            </div>
          </div>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
