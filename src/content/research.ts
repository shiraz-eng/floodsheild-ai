// Research notes shown on the public site (landing "Research" section and /research). Every figure comes from
// research/RESEARCH_EVIDENCE_REGISTER.csv (sources read 2026-12-02); keep both in step. Do not add a statistic here unless it
// is in the register as verified, and do not state an impact, partnership, prediction or live-data claim.

export type SourceId =
  | "S01"
  | "S02"
  | "S03"
  | "S04"
  | "S05"
  | "S06"
  | "S07"
  | "S08"
  | "S09"
  | "S10"
  | "S11"
  | "S12"
  | "S13"
  | "S14"
  | "S15"
  | "S16"
  | "S17"
  | "S18"
  | "S19"
  | "S20"
  | "S21";

export interface Source {
  id: SourceId;
  citation: string;
  url: string;
  /** What was and was not read; shown with the citation. */
  note?: string;
}

export const SOURCES: Record<SourceId, Source> = {
  S01: {
    id: "S01",
    citation:
      "United Nations Development Programme (2022, 28 October). Pakistan: Flood damages and economic losses over USD 30 billion and reconstruction needs over USD 16 billion [Press release].",
    url: "https://www.undp.org/pakistan/press-releases/pdna-pakistan-floods",
  },
  S02: {
    id: "S02",
    citation: "UNDP Climate Promise (2022, 29 October). Pakistan floods 2022: Post-disaster needs assessment.",
    url: "https://climatepromise.undp.org/research-and-reports/pakistan-floods-2022-post-disaster-needs-assessment",
    note: "Page read; the underlying PDNA main report was not read.",
  },
  S03: {
    id: "S03",
    citation:
      "World Weather Attribution (2022, 14 September). Climate change likely increased extreme monsoon rainfall, flooding highly vulnerable communities in Pakistan.",
    url: "https://www.worldweatherattribution.org/climate-change-likely-increased-extreme-monsoon-rainfall-flooding-highly-vulnerable-communities-in-pakistan/",
    note: "Names a peer-reviewed version (Otto et al., 2023, Environmental Research: Climate); not independently resolved.",
  },
  S04: {
    id: "S04",
    citation: "Asian Development Bank (2010, October). Pakistan edition [Newsletter, PDF].",
    url: "https://www.adb.org/sites/default/files/publication/29799/news-pakistan-201010.pdf",
  },
  S05: {
    id: "S05",
    citation:
      "ReliefWeb. Pakistan: Flash floods, Jun 2025 (GLIDE FL-2025-000100-PAK) [Disaster page quoting ECHO, 10 October 2025, citing UN OCHA; and IFRC, 14 January 2026].",
    url: "https://reliefweb.int/disaster/fl-2025-000100-pak",
  },
  S06: {
    id: "S06",
    citation: "National Disaster Management Authority, Pakistan. About NDMA.",
    url: "https://ndma.gov.pk/about",
    note: "The NDMA Act 2010 text was not read.",
  },
  S07: {
    id: "S07",
    citation: "Federal Flood Commission, Pakistan. PMD – FFD [Web page].",
    url: "https://ffc.gov.pk/pmd-ffd",
    note: "Low-quality page; used only for the role statement.",
  },
  S08: {
    id: "S08",
    citation: "Google Research. Flood forecasting.",
    url: "https://sites.research.google/floodforecasting",
  },
  S09: {
    id: "S09",
    citation: "Google (2024, 11 November). How we're helping partners with improved and expanded AI-based flood forecasting [Blog post].",
    url: "https://blog.google/innovation-and-ai/products/expanding-flood-forecasting-coverage-helping-partners/",
  },
  S10: {
    id: "S10",
    citation: "Global Disaster Alert and Coordination System. Overview.",
    url: "https://www.gdacs.org/About/overview.aspx",
  },
  S11: {
    id: "S11",
    citation: "Copernicus Emergency Management Service. About (On-Demand Mapping).",
    url: "https://mapping.emergency.copernicus.eu/about/",
  },
  S12: {
    id: "S12",
    citation: "NASA Earthdata. Floods near real-time data.",
    url: "https://www.earthdata.nasa.gov/topics/human-dimensions/floods/near-real-time-data",
  },
  S13: {
    id: "S13",
    citation: "ReliefWeb. About ReliefWeb. United Nations Office for the Coordination of Humanitarian Affairs.",
    url: "https://reliefweb.int/about",
  },
  S14: {
    id: "S14",
    citation: "UNDRR PreventionWeb. Sendai Framework at a glance.",
    url: "https://www.preventionweb.net/sendai-framework/sendai-framework-at-a-glance",
  },
  S15: {
    id: "S15",
    citation: "Early Warnings for All. Early Warnings for All.",
    url: "https://earlywarningsforall.org/site/early-warnings-all",
    note: "Only the stated aim is used; the initiative's own return-on-investment claim was not independently checked.",
  },
  S16: {
    id: "S16",
    citation:
      "Bhanye, J. (2025). Flood-tech frontiers: Smart but just? A systematic review of AI-driven urban flood adaptation and associated governance challenges. Discover Global Society, 3, Article 59.",
    url: "https://doi.org/10.1007/s44282-025-00190-9",
    note: "Abstract read; full text not read.",
  },
  S17: { id: "S17", citation: "United Nations. Goal 3: Good health and well-being.", url: "https://sdgs.un.org/goals/goal3" },
  S18: {
    id: "S18",
    citation: "United Nations. Goal 9: Industry, innovation and infrastructure.",
    url: "https://sdgs.un.org/goals/goal9",
  },
  S19: {
    id: "S19",
    citation: "United Nations. Goal 11: Sustainable cities and communities.",
    url: "https://sdgs.un.org/goals/goal11",
  },
  S20: { id: "S20", citation: "United Nations. Goal 13: Climate action.", url: "https://sdgs.un.org/goals/goal13" },
  S21: {
    id: "S21",
    citation: "United Nations. Goal 17: Partnerships for the goals.",
    url: "https://sdgs.un.org/goals/goal17",
  },
};

export type Block =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "stats"; items: { value: string; label: string }[] }
  | { type: "callout"; tone: "caution" | "info"; title: string; text: string }
  | { type: "table"; caption: string; head: string[]; rows: string[][] }
  | { type: "figure"; src: string; width: number; height: number; alt: string; caption: string };

export interface ResearchPost {
  slug: string;
  title: string;
  summary: string;
  category: "Impact" | "Climate" | "Institutions" | "Existing tools" | "AI" | "Method";
  /** Date the cited sources were read (ISO). */
  sourcesRead: string;
  sources: SourceId[];
  blocks: Block[];
}

export const POSTS: ResearchPost[] = [
  {
    slug: "three-flood-years",
    title: "Three flood years: what the official sources report",
    summary: "2010, 2022 and 2025 each have their own date, scope and method. Read them side by side, but not as one trend.",
    category: "Impact",
    sourcesRead: "2026-12-02",
    sources: ["S01", "S02", "S04", "S05"],
    blocks: [
      {
        type: "p",
        text: "Pakistan's recent monsoon disasters were documented by different organisations on different dates, so every number here carries its source and the day it was reported. They describe separate events. They are not a time series.",
      },
      {
        type: "stats",
        items: [
          { value: "20 million", label: "people affected, 2010 (ADB, October 2010)" },
          { value: "33 million", label: "people affected, 2022 (UNDP, 28 October 2022)" },
          { value: "> 6.9 million", label: "people affected, 2025 (as of 6 October 2025, ReliefWeb quoting OCHA via ECHO)" },
        ],
      },
      {
        type: "figure",
        src: "/research/affected-by-event.webp",
        width: 1200,
        height: 675,
        alt: "Bar chart of people affected: 20 million in 2010, 33 million in 2022 and 6.9 million in 2025, each at the date and source shown.",
        caption: "People affected as reported at the date shown. Different dates and methods, so not strictly comparable.",
      },
      { type: "h2", text: "What each source says" },
      {
        type: "table",
        caption: "Reported figures by event, as stated by each source",
        head: ["Event", "People affected", "Deaths", "Economic estimate", "Source"],
        rows: [
          [
            "2010 Indus floods (from 27 July)",
            "20 million",
            "Some 1,600",
            "Not shown. A damage figure attributed to ADB and the World Bank was seen only in a search result and is unverified.",
            "ADB (S04)",
          ],
          [
            "2022 monsoon",
            "33 million",
            "More than 1,730 (as stated 28 Oct 2022)",
            "Damages over USD 14.9 B; losses about USD 15.2 B; recovery needs at least USD 16.3 B",
            "UNDP (S01, S02)",
          ],
          [
            "2025 monsoon",
            "More than 6.9 million",
            "1,037 (as of 6 Oct 2025)",
            "About Rs822 billion (about USD 3 billion), IFRC, January 2026",
            "ReliefWeb (S05)",
          ],
        ],
      },
      {
        type: "p",
        text: "For 2022 the UNDP release also reports more than 8 million people displaced. For 2025, ReliefWeb lists 229,760 houses damaged or destroyed and 152,140 people in 949 relief camps as of 6 October 2025.",
      },
      { type: "h2", text: "The centre of harm moves" },
      {
        type: "p",
        text: "In 2025 the provincial split of deaths listed by ReliefWeb was Khyber Pakhtunkhwa 509, Punjab 322 and Sindh 90 (as of 6 October 2025). In 2022, Sindh bore close to 70% of damages and losses. These are different measures in different years, but they point the same way: flood risk is not one province's story.",
      },
      {
        type: "callout",
        tone: "caution",
        title: "Read with care",
        text: "Final NDMA totals for 2022 and the 2010 World Bank/ADB damage assessment were not read, so later or revised figures may differ. These are the numbers the cited pages stated on the dates shown.",
      },
    ],
  },
  {
    slug: "damage-loss-need",
    title: "Damage, loss and need: why the 2022 numbers are not one total",
    summary:
      "The post-disaster needs assessment reports three different quantities. Adding them together, or comparing them with other years, misleads.",
    category: "Impact",
    sourcesRead: "2026-12-02",
    sources: ["S01", "S02", "S05"],
    blocks: [
      {
        type: "p",
        text: "The UNDP-reported post-disaster needs assessment (PDNA) for the 2022 floods gives three headline figures. They answer three different questions, which is why they should be kept apart.",
      },
      {
        type: "figure",
        src: "/research/pdna-damage-loss-need.webp",
        width: 1200,
        height: 675,
        alt: "Bar chart of three 2022 flood quantities: damage over USD 14.9 billion, economic loss about USD 15.2 billion, recovery need at least USD 16.3 billion.",
        caption:
          "Three different quantities from the 2022 PDNA. The recovery need is a forward estimate and is not added to the other two.",
      },
      {
        type: "ul",
        items: [
          "Damage (over USD 14.9 billion): the value of destroyed physical assets.",
          "Economic loss (about USD 15.2 billion): lost production and income flows.",
          "Recovery need (at least USD 16.3 billion): what recovery and resilient reconstruction would require. It excludes new adaptation investment and the needs of private entities, and it is a forward estimate, not a cost already incurred.",
        ],
      },
      {
        type: "p",
        text: "The press-release headline of “over USD 30 billion” is damage plus economic loss only. The need is reported separately.",
      },
      { type: "h2", text: "Where the damage landed" },
      {
        type: "ul",
        items: [
          "Sector damage: housing about USD 5.6 billion, agriculture and livestock about USD 3.7 billion, transport and communications about USD 3.3 billion.",
          "Sindh bore close to 70% of total damages and losses.",
          "The PDNA projects that poverty could rise by 3.7 to 4.0 percentage points (8.4 to 9.1 million more people below the poverty line). That is a projection, not an observed outcome.",
        ],
      },
      {
        type: "callout",
        tone: "caution",
        title: "Do not compare across years",
        text: "The 2025 estimate of about Rs822 billion (about USD 3 billion, IFRC, January 2026) uses a different methodology and year. It should not be added to, or ranked against, the 2022 figures.",
      },
      {
        type: "p",
        text: "Why this matters for a coordination tool: if a screen shows a number, it should say which kind of number it is, where it came from and how old it is. The same rule governs how FloodShield AI labels official warnings, AI guidance and citizen reports.",
      },
    ],
  },
  {
    slug: "reading-climate-attribution",
    title: "Reading the 2022 climate attribution carefully",
    summary:
      "World Weather Attribution found a rainfall trend, large uncertainty and a role for vulnerability. Here is what it does and does not say.",
    category: "Climate",
    sourcesRead: "2026-12-02",
    sources: ["S03"],
    blocks: [
      {
        type: "p",
        text: "World Weather Attribution (WWA) published a rapid analysis of the 2022 monsoon rainfall on 14 September 2022. Its findings are often shortened to one number. The detail matters.",
      },
      {
        type: "stats",
        items: [
          {
            value: "about 75%",
            label: "greater 5-day maximum rainfall intensity over Sindh and Balochistan (observed trend, with 1.2 °C of warming)",
          },
          { value: "about 50%", label: "greater 60-day rainfall intensity in the Indus basin (observed trend)" },
          { value: "about 1 in 100 years", label: "return period of the rainfall event in today's climate" },
        ],
      },
      {
        type: "callout",
        tone: "caution",
        title: "Large uncertainty",
        text: "WWA states that these are observed trends with large uncertainty, that climate-model results show a much smaller change, and that the overall role of climate change is infeasible to quantify. We do not claim that climate change caused the floods.",
      },
      { type: "h2", text: "Vulnerability mattered too" },
      {
        type: "p",
        text: "WWA also lists factors that made the impact worse: homes, infrastructure and farmland close to flood plains; inadequate infrastructure; limited risk reduction before the event; an outdated river-management system; poverty; and ongoing instability.",
      },
      {
        type: "p",
        text: "The WWA page names a peer-reviewed version of the study (Otto et al., 2023, Environmental Research: Climate). We read the WWA page, not the paper.",
      },
    ],
  },
  {
    slug: "warning-and-response-chain",
    title: "Who does what: Pakistan's flood warning and response chain",
    summary: "NDMA coordinates, PMD's Flood Forecasting Division forecasts and warns. What we verified, and what we could not.",
    category: "Institutions",
    sourcesRead: "2026-12-02",
    sources: ["S06", "S07"],
    blocks: [
      {
        type: "p",
        text: "This is a summary of how official pages describe the roles. It is not a legal reading of the statute.",
      },
      {
        type: "ul",
        items: [
          "NDMA is the federal lead agency for disaster management. It is the executive arm of the National Disaster Management Commission (chaired by the Prime Minister), operates a National Emergency Operations Centre and says its early-warning wing works around the clock.",
          "The Flood Forecasting Division of the Pakistan Meteorological Department (Lahore) produces flood forecasts and warnings from national and international hydro-meteorological data and disseminates them to federal and provincial organisations and media.",
          "Provincial disaster management authorities (PDMAs) are mentioned on NDMA's page as bodies to be established and assisted. Their detailed duties were not verified here.",
        ],
      },
      {
        type: "callout",
        tone: "caution",
        title: "Not verified",
        text: "The text of the NDMA Act 2010 and the exact statutory allocation of warning responsibility were not read. The page describing the PMD division is of low quality and was used only for the role statement.",
      },
      { type: "h2", text: "Where FloodShield AI fits" },
      {
        type: "p",
        text: "FloodShield AI does not forecast and does not replace these bodies. In the prototype, alerts are drafted and published by authorised government users after an explicit authorization step, and appear to citizens as a separate class with source and time. In the demo scenario those alerts are simulated. We claim no partnership with NDMA, PMD or any provincial authority.",
      },
    ],
  },
  {
    slug: "existing-tools-and-the-gap",
    title: "What flood tools already exist, and the gap we are exploring",
    summary:
      "Forecasting, satellite mapping, alerting and information tools are well established. A single coordination workflow was not something we found.",
    category: "Existing tools",
    sourcesRead: "2026-12-02",
    sources: ["S08", "S09", "S10", "S11", "S12", "S13"],
    blocks: [
      {
        type: "p",
        text: "We compared FloodShield AI with five established systems. Capabilities below are recorded as each system's own page states them, read on 2 December 2026. This is not a product evaluation or benchmark.",
      },
      {
        type: "table",
        caption: "Established flood information systems, as stated on their own pages",
        head: ["System", "What it provides (as stated)", "Pakistan coverage"],
        rows: [
          [
            "Google Flood Hub",
            "Riverine forecasts up to 7 days; urban flash-flood probability up to 24 hours",
            "Not verified (not stated on the pages read)",
          ],
          [
            "NASA LANCE / Worldview",
            "Near-real-time floodwater extent layers for active floods",
            "Global imagery; Pakistan-specific products not verified",
          ],
          [
            "Copernicus EMS Mapping",
            "Free satellite-based mapping; rapid mapping in hours to days; activated by authorised users",
            "Not verified",
          ],
          ["GDACS", "Disaster notifications and a coordination platform (Virtual OSOCC) for responders", "Not verified"],
          ["ReliefWeb (UN OCHA)", "Curated humanitarian information from more than 4,000 sources", "Pakistan disaster pages exist"],
        ],
      },
      { type: "h2", text: "The bounded gap" },
      {
        type: "p",
        text: "In the pages we read, we did not find a single role-based workflow that links citizen help requests, official warnings, verified shelters, responder assignment, donor pledges and recovery tracking, with AI guidance kept visibly separate from official warnings and authorised by a person before any action. That is the space FloodShield AI explores.",
      },
      {
        type: "callout",
        tone: "caution",
        title: "What this does not show",
        text: "Not finding something in the pages we read is not proof that it does not exist. This is a product gap in coordination workflow, not a proven academic research gap, and there has been no user study or controlled evaluation.",
      },
      { type: "h2", text: "What FloodShield AI does and does not do" },
      {
        type: "ul",
        items: [
          "Does (prototype): help request, verification, assignment and status; a request is shown as received only after the server confirms it; official warnings, AI guidance and user reports kept as separate classes; an advisory AI planner.",
          "Does not: forecast floods, map flood extent from satellites, or send national alerts.",
          "Status: the workflow is built, and one end-to-end run against a development database with synthetic accounts succeeded on 3 December 2026. It has not been evaluated with real users.",
          "Possible future step (proposed, not built): consuming verified forecast or satellite feeds, which would need confirmed licences and a decision record.",
        ],
      },
    ],
  },
  {
    slug: "ai-guardrails",
    title: "AI for flood response: promise, risks and how the planner is bounded",
    summary:
      "What the literature warns about, and the limits we built into the advisory AI Flood Action Planner, including where it is unproven.",
    category: "AI",
    sourcesRead: "2026-12-02",
    sources: ["S09", "S15", "S16"],
    blocks: [
      {
        type: "p",
        text: "AI is already used at the hazard layer. Google Flood Hub publishes AI-driven river forecasts, and says its public forecasts appear only at points with gauges whose accuracy can be verified, because much of the world lacks reliable sensors (S09). FloodShield AI does something different: it advises on coordination and never forecasts.",
      },
      { type: "h2", text: "What the literature warns about" },
      {
        type: "p",
        text: "A systematic review of AI-driven urban flood adaptation (20 studies, 2014 to 2024; we read the abstract only) reports that AI can improve predictive precision and decision speed, but that effectiveness depends on data quality, model transparency, digital inequality and institutional readiness. It also notes poor transferability across geographies, a lack of participatory design and the risk of excluding marginalised communities. The review concerns urban adaptation and is not specific to Pakistan.",
      },
      { type: "h2", text: "How the AI Flood Action Planner is bounded" },
      {
        type: "ul",
        items: [
          "Advisory only: it has no write path and cannot dispatch, publish or change anything.",
          "It receives aggregates and verified records only: no names, contacts, exact locations, coordinates or user identifiers.",
          "Its output answers what is happening, what to do now and what next, with evidence references, confidence, uncertainty and a human-review flag.",
          "If the AI is unavailable or its output fails validation, a rules-based fallback runs and is labelled as such.",
          "It makes no prediction. No rainfall or river forecast is connected.",
        ],
      },
      {
        type: "figure",
        src: "/landing/planner.webp",
        width: 1000,
        height: 729,
        alt: "Screenshot of the AI Flood Action Planner in the demo, showing advisory guidance, confidence levels, source references, uncertainty notes and a human review required flag.",
        caption: "The planner in the demo: advisory, with sources, uncertainty and a human-review flag. Simulated scenario data.",
      },
      {
        type: "callout",
        tone: "caution",
        title: "Reliability is not proven",
        text: "In a live smoke test on 2 December 2026 with the Gemini adapter, three reported calls gave one usable result, one invalid output after about a minute and one provider error. The demo uses canned or rules-based output, no field safety measurement exists, and the provider's data-use terms still need review before any non-synthetic data is sent.",
      },
      {
        type: "p",
        text: "Digital exclusion is a real limit too. Offline and low-connectivity support is deferred, so people without a phone or a connection are not served by the current build.",
      },
    ],
  },
  {
    slug: "method-limits-and-sdgs",
    title: "How we did this research, what it cannot tell you, and SDG alignment",
    summary:
      "A targeted, source-verified review with stated limits, and an honest mapping to the Sustainable Development Goals: alignment, not achieved impact.",
    category: "Method",
    sourcesRead: "2026-12-02",
    sources: ["S14", "S17", "S18", "S19", "S20", "S21"],
    blocks: [
      { type: "h2", text: "Method" },
      {
        type: "ul",
        items: [
          "Seven questions: the three flood years, geographic vulnerability, institutional roles, comparison with existing tools, GIS and AI in disaster management, the research gap, and SDG alignment.",
          "Sources were located by web search, then every source we cite was opened and read. A claim seen only in a search snippet was not used.",
          "Each statistic is recorded in an evidence register with value, unit, type, date, scope, source and verification status. Damage, loss and need are never added together.",
          "Competitor capability is recorded only as stated on that system's own page; if a capability is not stated, it is written as not verified.",
        ],
      },
      { type: "h2", text: "Limits" },
      {
        type: "ul",
        items: [
          "This is a targeted, source-verified review, not a systematic literature review. No database search protocol or inclusion criteria were run.",
          "Peer-reviewed coverage is thin: one review abstract and the paper named by World Weather Attribution.",
          "Not read: the PDNA main report, NDMA situation reports, the NDMA Act text and the 2010 World Bank release.",
          "The search tool was US-only, so Pakistani primary sources may be under-sampled. Web pages change; all were accessed on 2 December 2026.",
        ],
      },
      { type: "h2", text: "SDG alignment" },
      {
        type: "p",
        text: "The table maps the prototype's design intent to the wording of each UN target (abbreviated). It is alignment, not achieved impact.",
      },
      {
        type: "table",
        caption: "Sustainable Development Goal targets and the prototype's design intent",
        head: ["Target", "Design intent", "Status"],
        rows: [
          [
            "3.d Early warning and risk management capacity",
            "Official alerts, safety guidance, shelter information",
            "Prototype; health-specific features not built",
          ],
          ["9.1 Resilient infrastructure", "Secure, role-based digital coordination with an audit log", "Partly built; not deployed"],
          [
            "11.5 Fewer deaths and losses from disasters",
            "Faster request routing, verified shelters, human-authorised dispatch",
            "Design intent; no measured effect",
          ],
          ["13.1 Resilience to climate-related hazards", "Preparedness and recovery coordination", "Design intent"],
          [
            "17.17 Effective partnerships",
            "Government, NGO and donor roles in one workflow",
            "Design intent; no partnership with any government body is claimed",
          ],
        ],
      },
      {
        type: "callout",
        tone: "info",
        title: "No impact is claimed",
        text: "There is no deployment, no user base and no measured outcome. The Sendai Framework (targets A to D) and Early Warnings for All frame the goal; they do not describe results from this prototype.",
      },
    ],
  },
];

export const POSTS_BY_SLUG: Record<string, ResearchPost> = Object.fromEntries(POSTS.map((p) => [p.slug, p]));

/** Posts surfaced on the landing page, in display order. */
export const LANDING_POST_SLUGS = ["three-flood-years", "existing-tools-and-the-gap", "ai-guardrails"] as const;

/** Words per minute used for the reading-time estimate. */
const WPM = 200;

export function blockText(b: Block): string {
  switch (b.type) {
    case "p":
    case "h2":
      return b.text;
    case "ul":
      return b.items.join(" ");
    case "stats":
      return b.items.map((i) => `${i.value} ${i.label}`).join(" ");
    case "callout":
      return `${b.title} ${b.text}`;
    case "table":
      return [...b.head, ...b.rows.flat()].join(" ");
    case "figure":
      return b.caption;
  }
}

export function postText(post: ResearchPost): string {
  return post.blocks.map(blockText).join(" ");
}

export function readingMinutes(post: ResearchPost): number {
  const words = postText(post).split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / WPM));
}

/** "2026-12-02" -> "2 Dec 2026" without time-zone drift. */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${d} ${months[m - 1]} ${y}`;
}
