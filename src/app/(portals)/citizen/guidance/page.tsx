"use client";
import { useState } from "react";
import { AdvisoryMark } from "@/components/shared/domain";
import { Banner } from "@/components/feedback/states";
import { Card, CardHeader, PageHeader } from "@/components/ui/core";
import { Tabs, TabPanel } from "@/components/ui/overlay";
import Link from "next/link";

const GUIDE: Record<string, { title: string; lead: string; items: string[] }> = {
  before: {
    title: "Before a flood",
    lead: "Prepare now, while it is calm.",
    items: [
      "Prepare an emergency kit (water, food, medicines, torch, radio).",
      "Keep important documents in a waterproof bag.",
      "Know your nearest evacuation route and verified shelter.",
      "Charge phones and power banks; save emergency numbers.",
      "Agree a meeting point with your household.",
      "Follow official alerts only.",
    ],
  },
  during: {
    title: "During a flood",
    lead: "Act on official instructions. Your safety comes first.",
    items: [
      "Move to higher ground if water is rising.",
      "Never walk, swim or drive through floodwater.",
      "Switch off electricity at the main if water reaches sockets, only if safe to do so.",
      "Evacuate if officials tell you to; use verified shelters.",
      "If you need help and cannot leave safely, submit a help request or call your emergency number.",
      "Keep away from damaged bridges and power lines.",
    ],
  },
  after: {
    title: "After a flood",
    lead: "Return only when officials say it is safe.",
    items: [
      "Do not return until authorities confirm it is safe.",
      "Photograph damage for your own records, then submit a damage report.",
      "Avoid floodwater; it can carry contamination.",
      "Have electrics and gas checked before use.",
      "Throw away food that touched floodwater.",
      "Track recovery assistance in the portal.",
    ],
  },
};

export default function SafetyGuidance() {
  const [tab, setTab] = useState("during");
  const [done, setDone] = useState<Record<string, boolean>>({});
  const g = GUIDE[tab];
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Safety Guidance" subtitle="Stay safe before, during and after a flood." actions={<AdvisoryMark />} />
      <div className="mb-4">
        <Banner tone="warning" title="Emergency">
          If you are in immediate danger, call your local emergency number first. This prototype does not contact emergency services.
        </Banner>
      </div>
      <Card>
        <Tabs
          label="Guidance phases"
          value={tab}
          onValueChange={setTab}
          tabs={Object.entries(GUIDE).map(([value, v]) => ({ value, label: v.title }))}
        >
          {Object.entries(GUIDE).map(([value, v]) => (
            <TabPanel key={value} value={value}>
              <CardHeader title={v.title} subtitle={v.lead} />
              <ul className="divide-y divide-fs-border">
                {v.items.map((it) => {
                  const k = `${value}:${it}`;
                  return (
                    <li key={k}>
                      <label className="flex min-h-12 cursor-pointer items-start gap-3 px-4 py-3 text-sm">
                        <input
                          type="checkbox"
                          checked={!!done[k]}
                          onChange={(e) => setDone({ ...done, [k]: e.target.checked })}
                          className="mt-0.5 size-5 shrink-0 accent-[#1764B0]"
                        />
                        <span className={done[k] ? "text-fs-muted line-through" : ""}>{it}</span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </TabPanel>
          ))}
        </Tabs>
        <p className="border-t border-fs-border px-4 py-2 text-xs text-fs-muted">
          Checklist ticks are kept in this browser only (prototype). Official instructions for the current event are in{" "}
          <Link href="/citizen/alerts" className="text-fs-action underline">
            Alerts
          </Link>
          .
        </p>
      </Card>
      <p className="mt-3 text-xs text-fs-muted">
        General guidance written for the prototype. In production it would cite the issuing authority; no authority is claimed here. Viewing{" "}
        {g.title.toLowerCase()}.
      </p>
    </div>
  );
}
