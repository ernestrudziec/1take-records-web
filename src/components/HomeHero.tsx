"use client";

import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { LocationMap } from "@/components/LocationMap";
import { siteConfig } from "@/lib/navigation";
import { studioLocation } from "@/lib/location";

export function HomeHero() {
  const containerRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

      tl.from("[data-hero-logo]", {
        y: 40,
        opacity: 0,
        scale: 0.96,
        duration: 1.1,
      })
        .from(
          "[data-hero-fade]",
          {
            y: 24,
            opacity: 0,
            duration: 0.8,
            stagger: 0.1,
          },
          "-=0.5",
        )
        .from(
          "[data-hero-cta]",
          {
            y: 16,
            opacity: 0,
            duration: 0.6,
            stagger: 0.08,
          },
          "-=0.3",
        )
        .from(
          "[data-hero-map]",
          {
            y: 24,
            opacity: 0,
            duration: 0.8,
          },
          "-=0.2",
        );
    },
    { scope: containerRef },
  );

  return (
    <section
      ref={containerRef}
      className="relative flex flex-col items-center overflow-hidden px-5 pb-12 pt-10 text-center sm:px-6 sm:pb-20 md:pt-24"
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.07),transparent_55%)]" />

      <div className="relative mx-auto flex w-full max-w-2xl flex-col items-center">
        <div data-hero-logo className="mb-6 sm:mb-10">
          <Image
            src="/logo.png"
            alt="1take.records"
            width={480}
            height={180}
            priority
            className="mx-auto h-auto w-full max-w-[min(78vw,18rem)] sm:max-w-[min(90vw,28rem)]"
          />
        </div>

        <p
          data-hero-fade
          className="text-xs font-medium uppercase tracking-[0.35em] text-zinc-500"
        >
          {siteConfig.tagline}
        </p>

        <p
          data-hero-fade
          className="mt-4 max-w-lg text-sm leading-relaxed text-zinc-400 sm:mt-6 md:text-base"
        >
          Nagrania, miks, mastering i produkcja — jeden take, jeden standard.
          Studio na {studioLocation.fullAddress}.
        </p>

        <div className="mt-8 flex w-full max-w-sm flex-col gap-3 sm:mt-10 sm:max-w-none sm:flex-row sm:flex-wrap sm:items-center sm:justify-center sm:gap-4">
          <Link
            data-hero-cta
            href="/booking"
            className="inline-flex items-center justify-center border border-white bg-white px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-black transition-colors hover:bg-zinc-200 sm:py-3"
          >
            Booking
          </Link>
          <a
            data-hero-cta
            href="#studio"
            className="inline-flex items-center justify-center border border-white/20 px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-white transition-colors hover:border-white/50 sm:py-3"
          >
            Studio
          </a>
          <a
            data-hero-cta
            href="#narzedzia"
            className="inline-flex items-center justify-center border border-white/20 px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-white transition-colors hover:border-white/50 sm:py-3"
          >
            Narzędzia
          </a>
          <a
            data-hero-cta
            href="#o-nas"
            className="inline-flex items-center justify-center border border-white/20 px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-white transition-colors hover:border-white/50 sm:py-3"
          >
            O nas
          </a>
          <a
            data-hero-cta
            href="#kontakt"
            className="inline-flex items-center justify-center border border-white/20 px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.2em] text-white transition-colors hover:border-white/50 sm:py-3"
          >
            Kontakt
          </a>
        </div>
        {/* The DAW is a standalone HTML document, outside the App Router layout. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a
          href="/"
          data-hero-fade
          className="mt-6 text-sm text-zinc-400 hover:text-white"
        >
          1take Studio · DAW na Maca ↗
        </a>
      </div>

      <div data-hero-map className="relative mx-auto mt-10 w-full max-w-3xl sm:mt-16">
        <LocationMap height="h-52 sm:h-64 md:h-80" />
        <a
          href={studioLocation.mapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 inline-flex text-xs font-medium uppercase tracking-[0.15em] text-zinc-500 transition-colors hover:text-white"
        >
          Wyznacz trasę →
        </a>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-white/20 to-transparent" />
    </section>
  );
}
