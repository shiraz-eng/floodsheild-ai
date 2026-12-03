import Image from "next/image";
import { BrowserFrame } from "./browser-frame";

/** Hero visual: real screenshots of the simulated demo (desktop command center + phone alerts) over a soft gradient. */
export function HeroShowcase() {
  return (
    <figure className="relative mx-auto w-full max-w-xl pb-10 pl-6 sm:pl-10">
      <div
        aria-hidden
        className="absolute -inset-x-4 -top-6 bottom-0 rounded-[2.5rem] bg-gradient-to-br from-sky-200 via-blue-100 to-white"
      />
      <div aria-hidden className="absolute -right-6 top-10 size-24 rounded-full bg-fs-action/15 blur-2xl" />
      <div className="relative">
        <BrowserFrame
          src="/landing/command-center.webp"
          alt="Screenshot of the Government Portal command center showing the simulated Riverbend flood scenario: incident counts, an overview map and resource availability."
          width={1200}
          height={675}
          label="Government Portal · Command Center"
          sizes="(min-width: 1024px) 560px, 90vw"
          priority
        />
        <div className="absolute -bottom-8 -left-6 w-[26%] min-w-24 rounded-[1.4rem] border-[5px] border-fs-navy bg-fs-navy shadow-xl shadow-blue-900/30 sm:-left-10">
          <Image
            src="/landing/mobile-alerts.webp"
            alt="Screenshot of the Citizen Portal flood alerts page on a phone, showing official, verified, simulated alerts."
            width={375}
            height={860}
            sizes="140px"
            className="h-auto w-full rounded-[1rem]"
          />
        </div>
      </div>
      <figcaption className="relative mt-12 text-center text-xs font-medium text-fs-muted">
        Screenshots of the demo. All data shown is simulated scenario data.
      </figcaption>
    </figure>
  );
}
