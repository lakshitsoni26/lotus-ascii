"use client";

import { type ReactNode, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const Header3D = dynamic(() => import("@/components/Header3D"), {
  ssr: false,
  loading: () => <div className="h-full w-full bg-white" aria-hidden="true" />,
});

export interface LandingExperienceProps {
  children: ReactNode;
}

export default function LandingExperience({ children }: LandingExperienceProps) {
  const [smartAlerts, setSmartAlerts] = useState(true);
  const pageRef = useRef<HTMLElement>(null);
  const scrollProgressRef = useRef(0);

  useEffect(() => {
    const context = gsap.context(() => {
      ScrollTrigger.create({
        trigger: pageRef.current,
        start: "top top",
        end: "bottom bottom",
        scrub: 0.6,
        onUpdate: (self) => {
          scrollProgressRef.current = self.progress;
        },
      });
    }, pageRef);

    return () => context.revert();
  }, []);

  return (
    <main
      ref={pageRef}
      className="flex min-h-screen flex-col bg-white font-sans text-black"
    >
      <section
        aria-label="Hero animation"
        className="relative w-full overflow-hidden"
        style={{ height: "62vh", minHeight: "420px" }}
      >
        <Header3D
          scrollProgressRef={scrollProgressRef}
          alertsActive={smartAlerts}
        />
      </section>

      <section
        aria-label="Workspace controls"
        className="flex w-full flex-wrap items-center justify-between gap-4 border-t border-b border-gray-100 px-6 py-4 md:px-8"
      >
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            className="cursor-pointer bg-black px-6 py-2 text-sm font-medium text-white transition-colors hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
          >
            + New Watchlist
          </button>
          <button
            type="button"
            className="cursor-pointer bg-black px-6 py-2 text-sm font-medium text-white transition-colors hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
          >
            Launch Terminal
          </button>
        </div>

        <div className="flex items-center space-x-3">
          <button
            type="button"
            onClick={() => setSmartAlerts((prev) => !prev)}
            className={`flex h-6 w-12 cursor-pointer items-center rounded-full px-1 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black ${
              smartAlerts ? "bg-[#34C759]" : "bg-gray-300"
            }`}
            aria-label="Toggle Smart Alerts"
            aria-pressed={smartAlerts}
          >
            <span
              className={`h-4 w-4 rounded-full bg-white transition-transform ${
                smartAlerts ? "translate-x-6" : "translate-x-0"
              }`}
            />
          </button>
          <span className="text-sm font-medium">Smart Alerts</span>
        </div>
      </section>

      {children}
    </main>
  );
}
