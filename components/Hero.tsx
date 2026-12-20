"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useEffect, useState } from "react";

const HERO_ACCENT = "#ff5a3d";

export default function Hero() {
  const [brokenText, setBrokenText] = useState("B");
  const typedSuffix = brokenText.length > 3 ? brokenText.slice(3) : "";

  useEffect(() => {
    const word = "Broken";
    let index = 1;
    let pauseTimer = 0;
    const typeTimer = window.setInterval(() => {
      if (index >= word.length) {
        window.clearInterval(typeTimer);
        pauseTimer = window.setTimeout(() => setBrokenText("Broken"), 220);
        return;
      }
      setBrokenText(word.slice(0, index + 1));
      index += 1;
    }, 120);

    return () => {
      window.clearInterval(typeTimer);
      window.clearTimeout(pauseTimer);
    };
  }, []);

  return (
    <section
      id="home"
      className="relative isolate flex min-h-[100svh] w-full flex-col justify-center overflow-hidden bg-[#100d1e] px-5 pb-8 pt-20 text-left text-white sm:px-8 lg:flex-row lg:items-center lg:justify-start lg:px-12 lg:pb-14 lg:pt-28"
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.45, ease: "easeOut" }}
        className="absolute inset-0 z-0"
      >
        <picture className="absolute inset-0 block h-full w-full">
            <source media="(max-width: 767px)" srcSet="/heritage-family-djembe-portrait.webp" />
          <img
            src="/heritage-family-djembe.webp"
            alt="Cameroonian family gathered around a djembe drum"
            fetchPriority="high"
              className="absolute inset-0 h-full w-full object-cover object-[76%_center] sm:object-[72%_center] lg:object-[64%_50%] xl:object-[62%_50%]"
          />
        </picture>
      </motion.div>

      <div className="pointer-events-none absolute inset-0 z-10 bg-[linear-gradient(180deg,rgba(8,12,32,0.08)_0%,rgba(8,12,32,0.22)_28%,rgba(8,12,32,0.76)_55%,rgba(8,12,32,0.94)_100%)] lg:bg-[linear-gradient(90deg,rgba(12,10,29,0.98)_0%,rgba(12,10,29,0.92)_28%,rgba(12,10,29,0.66)_48%,rgba(12,10,29,0.12)_74%,rgba(12,10,29,0.06)_100%)]" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[62%] opacity-[0.18] sm:hidden" style={{ backgroundImage: "url('/logos_and_pwas/sawai.svg')", backgroundSize: '440px auto', backgroundPosition: 'center bottom', backgroundRepeat: 'repeat' }} />
      <div className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-b from-[#100d1e]/10 via-transparent to-[#100d1e]/30 lg:from-[#100d1e]/35 lg:to-[#100d1e]/55" />
      <div className="pointer-events-none absolute inset-x-0 bottom-[22%] z-10 h-[42%] bg-[radial-gradient(ellipse_at_50%_70%,rgba(5,14,39,0.78)_0%,rgba(5,14,39,0.48)_46%,transparent_78%)] sm:hidden" />
      <svg className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-[88%] w-full sm:hidden" viewBox="0 0 1000 680" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="hero-bottom-wave" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#100d1e" stopOpacity="0.18" />
            <stop offset="34%" stopColor="#100d1e" stopOpacity="0.82" />
            <stop offset="100%" stopColor="#100d1e" stopOpacity="0.98" />
          </linearGradient>
        </defs>
        <path d="M0 360 C150 335 300 430 470 360 C650 290 790 220 1000 180 L1000 680 L0 680 Z" fill="url(#hero-bottom-wave)" />
      </svg>
      <div className="pointer-events-none absolute -bottom-24 left-[-20%] z-10 h-72 w-[90%] rounded-full bg-[#ff5a3d]/10 blur-3xl" />

      <div className="relative z-20 mx-auto flex w-full max-w-7xl flex-col">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
          className="ml-0 flex w-full max-w-[52rem] translate-y-6 flex-col items-center text-center sm:translate-y-0 sm:ml-2 sm:items-start sm:text-left lg:ml-3 xl:ml-6"
        >
          <p className="mb-5 text-[9px] font-semibold uppercase tracking-[0.24em] text-white/75 sm:mb-7 sm:text-xs">
            SawaFlix <span className="mx-1.5 h-px w-5 translate-y-[-3px] inline-block bg-[#ff5a3d]" /> Cameroon
          </p>

          <h1 aria-label="Broken stories, restored." className="max-w-[44rem] text-[2.35rem] min-[360px]:text-[2.65rem] min-[390px]:text-[2.85rem] font-black leading-[0.96] tracking-[-0.055em] text-white sm:text-5xl lg:text-[6.2rem]">
            <span className="block whitespace-nowrap text-[length:inherit]" style={{ color: HERO_ACCENT }} aria-hidden="true">
              <span>{brokenText.slice(0, 2)}</span>
              {brokenText.length > 2 && (
                <span className="relative mx-[0.025em] inline-flex h-[0.66em] w-[0.66em] translate-y-[0.025em] items-center justify-center overflow-hidden rounded-full bg-white align-baseline shadow-[0_0_24px_rgba(255,255,255,0.28)]">
                  <motion.span
                    className="relative block h-full w-full rounded-full"
                    animate={{ rotate: 360 }}
                    transition={{ duration: 12, ease: "linear", repeat: Infinity }}
                  >
                    <Image src="/logos_and_pwas/loaderLogo.png" alt="" fill sizes="72px" className="rounded-full object-cover" />
                  </motion.span>
                </span>
              )}
              {typedSuffix.split("").map((letter, index) => (
                <span
                  key={`${letter}-${index}`}
                  className={`inline-block ${letter === "k" ? "translate-y-[0.13em] rotate-[4deg]" : letter === "n" ? "translate-y-[-0.08em] rotate-[-7deg]" : "translate-y-[0.04em] rotate-[2deg]"}`}
                >
                  {letter}
                </span>
              ))}
              <motion.span
                animate={{ opacity: [0, 1, 0] }}
                transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
                className="ml-[0.035em] inline-block h-[0.82em] w-[0.045em] translate-y-[0.06em] rounded-full bg-white/80 align-middle"
              />
              <span className="ml-[0.12em] text-white">stories,</span>
            </span>
            <span className="mt-1 block text-white">restored.</span>
          </h1>

          <p className="mt-5 max-w-[34rem] text-pretty text-[15px] leading-6 text-white/95 sm:mt-7 sm:text-base sm:leading-7 lg:max-w-[34rem] lg:text-lg">
            Culture, learning and endless entertainment, brought together in one place. Discover stories, music and local vibes worth sharing.
          </p>

          <div className="mt-5 flex items-center justify-center sm:mt-8 sm:justify-start">
            <Link
              href="/onboarding"
              className="group inline-flex min-h-12 items-center justify-center gap-3 rounded-lg border border-white/70 bg-white px-7 py-3 text-sm font-bold text-[#171326] shadow-[0_10px_35px_rgba(0,0,0,0.22)] transition-[background-color,border-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-white hover:bg-white/90 hover:shadow-[0_14px_40px_rgba(255,255,255,0.16)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:px-8 sm:text-base"
            >
              Get Started
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
