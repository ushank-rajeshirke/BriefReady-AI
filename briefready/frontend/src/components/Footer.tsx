"use client";

import React, { useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { ArrowRight, Lock, Radar, ScanText, ShieldCheck } from "lucide-react";
import { BriefReadyLogo } from "./BriefReadyLogo";
import { ResourcesModal } from "./ResourcesModal";

interface FooterProps {
  /** Render the bold Deep Sapphire closing CTA band (true on landing page) */
  showClosingBand?: boolean;
}

const DOCK_ICONS = [
  { id: "parse", label: "Parse", icon: ScanText, color: "text-[#2563EB] " },
  { id: "verify", label: "Verify", icon: ShieldCheck, color: "text-[#059669] " },
  { id: "probe", label: "Probe", icon: Radar, color: "text-[#0891B2] " },
  { id: "lock", label: "Lock", icon: Lock, color: "text-[#1E3A8A] " },
];

export function Footer({ showClosingBand = true }: FooterProps) {
  const [resourcesOpen, setResourcesOpen] = useState(false);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <>
      <footer
        className={clsx(
 "relative overflow-hidden text-[#0F172A] transition-colors duration-300",
          showClosingBand ? "bg-[#F4F8FC]" : "bg-[#EFEDE7]"
        )}
      >
        {showClosingBand && (
          <section className="relative overflow-hidden bg-gradient-to-br from-[#13255B] via-[#1E3A8A] to-[#19357E] text-white">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_18%_22%,rgba(34,211,238,0.22),transparent_42%),radial-gradient(circle_at_84%_78%,rgba(47,111,240,0.42),transparent_48%)]" />
            <div className="pointer-events-none absolute inset-0 opacity-20 [background-image:radial-gradient(rgba(255,255,255,0.28)_1px,transparent_1px)] [background-size:26px_26px]" />

            <div className="relative mx-auto flex max-w-7xl flex-col items-center px-6 py-20 text-center sm:py-24">
              <BriefReadyLogo
                variant="inverted"
                size="lg"
                showWordmark
                showTagline
                animate={false}
                className="flex-col text-center sm:flex-row sm:text-left"
              />

              <h2 className="mt-9 font-display text-4xl font-extrabold tracking-[-0.04em] text-white sm:text-6xl">
                AI sorts. <span className="text-[#22D3EE]">You decide.</span>
              </h2>
              <p className="mt-4 max-w-xl text-base text-blue-100/85 sm:text-lg">
                Turn messy client chats into quotable, clause-verified briefs before
                writing a single line of code or moving a pixel.
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
                <Link
                  href="/workspace"
                  className="group inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-[#13255B] shadow-lg transition hover:bg-[#ECFEFF]"
                >
                  Launch Workspace
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </Link>
                <Link
                  href="/scope-lock"
                  className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/18"
                >
                  Try Scope-Lock Diff
                </Link>
              </div>

              <div className="mt-12 grid w-full max-w-4xl grid-cols-1 gap-3 border-t border-white/15 pt-7 sm:grid-cols-3">
                {[
                  { name: "Ushank Rajeshirke", role: "Frontend & Architecture" },
                  { name: "Atharva Singh Chouhan", role: "Backend Developer" },
                  { name: "Prince Kumar", role: "AI / ML Developer" },
                ].map((member) => (
                  <div
                    key={member.name}
                    className="rounded-xl border border-white/12 bg-white/6 px-4 py-3 text-left backdrop-blur-sm"
                  >
                    <p className="text-sm font-semibold text-white">{member.name}</p>
                    <p className="mt-0.5 font-mono text-[11px] text-cyan-200/85">
                      {member.role}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* Minimal, Airy Brandora-Style Light Footer */}
        <div
          className={clsx(
 "border-t",
            showClosingBand
              ? "border-slate-200/80 bg-[#F4F8FC]"
              : "border-[#DEDAD0] bg-[#EFEDE7]"
          )}
        >
          <div className="mx-auto max-w-[1360px] px-6 pt-16 sm:pt-20 lg:px-10">
            {/* Top Row: Brand mark on left, 3 slim columns on right */}
            <div className="flex flex-col justify-between gap-12 lg:flex-row lg:items-start">
              <div className="shrink-0">
                <Link href="/" aria-label="BriefReady Home" className="inline-flex items-center">
                  <BriefReadyLogo
                    variant="light"
                    size="sm"
                    showWordmark
                    animate={false}
                  />
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-10 sm:grid-cols-3 sm:gap-14 lg:gap-20">
                <div>
                  <h3 className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#64748B] ">
                    Product
                  </h3>
                  <ul className="mt-4 space-y-2.5 text-[13.5px] text-[#334155] ">
                    <li>
                      <Link
                        href="/workspace?tab=quarantine"
                        className="transition-colors hover:text-[#2563EB] "
                      >
                        Assumption Quarantine
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/workspace?tab=gaps"
                        className="transition-colors hover:text-[#2563EB] "
                      >
                        Expectation-Gap Cards
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/workspace?tab=gaps"
                        className="transition-colors hover:text-[#2563EB] "
                      >
                        Conflict Alerts
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/scope-lock"
                        className="transition-colors hover:text-[#2563EB] "
                      >
                        Scope-Lock Diff
                      </Link>
                    </li>
                  </ul>
                </div>

                <div>
                  <h3 className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#64748B] ">
                    Pages
                  </h3>
                  <ul className="mt-4 space-y-2.5 text-[13.5px] text-[#334155] ">
                    <li>
                      <Link
                        href="/"
                        className="transition-colors hover:text-[#2563EB] "
                      >
                        Home
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/scope-lock"
                        className="transition-colors hover:text-[#2563EB] "
                      >
                        Scope Lock
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/use-cases"
                        className="transition-colors hover:text-[#2563EB] "
                      >
                        Use Cases
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/how-it-works"
                        className="transition-colors hover:text-[#2563EB] "
                      >
                        How it Works
                      </Link>
                    </li>
                  </ul>
                </div>

                <div>
                  <h3 className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[#64748B] ">
                    Resources
                  </h3>
                  <ul className="mt-4 space-y-2.5 text-[13.5px] text-[#334155] ">
                    <li>
                      <Link
                        href="/use-cases"
                        className="transition-colors hover:text-[#2563EB] "
                      >
                        Ten Scope Traps
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/how-it-works"
                        className="transition-colors hover:text-[#2563EB] "
                      >
                        Clarity Station
                      </Link>
                    </li>
                    <li>
                      <Link
                        href="/workspace"
                        className="transition-colors hover:text-[#2563EB] "
                      >
                        Explore Demo
                      </Link>
                    </li>
                    <li>
                      <button
                        type="button"
                        onClick={() => setResourcesOpen(true)}
                        className="transition-colors hover:text-[#2563EB] "
                      >
                        Resources index
                      </button>
                    </li>
                  </ul>
                </div>
              </div>
            </div>

            {/* Hairline Divider + Thin Meta Strip */}
            <div className="mt-14 border-t border-slate-200/80 pt-6 ">
              <div className="flex flex-col items-start justify-between gap-3 font-mono text-[11px] uppercase tracking-[0.12em] text-[#64748B] sm:flex-row sm:items-center">
                <span>© 2026 BriefReady</span>
                <span>Team Caraxes · Zero silent assumptions.</span>
                <button
                  type="button"
                  onClick={scrollToTop}
                  className="transition-colors hover:text-[#2563EB] "
                >
                  Back to top ↑
                </button>
              </div>
            </div>
          </div>

          {/* Edge-to-Edge Outlined Watermark + Floating Module Dock */}
          <div className="relative mt-8 overflow-hidden pt-4 sm:mt-10">
            <div
              aria-hidden="true"
              className="br-footer-watermark pointer-events-none select-none whitespace-nowrap text-center font-display text-[clamp(52px,15.6vw,250px)] font-extrabold leading-[0.78] tracking-[-0.055em]"
            >
              BRIEFREADY
            </div>

            <div className="pointer-events-none absolute inset-x-0 bottom-5 flex justify-center px-4 sm:bottom-7">
              <div className="pointer-events-auto inline-flex items-center gap-3 rounded-full border border-slate-200/90 bg-white/95 px-4 py-2 shadow-[0_14px_34px_-12px_rgba(15,23,42,0.18)] backdrop-blur-md ">
                <div className="flex items-center gap-1.5">
                  {DOCK_ICONS.map((mod) => {
                    const Icon = mod.icon;
                    return (
                      <span
                        key={mod.id}
                        title={mod.label}
                        className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-200/80 bg-[#F4F8FC] "
                      >
                        <Icon className={`h-3.5 w-3.5 ${mod.color}`} />
                      </span>
                    );
                  })}
                </div>
                <span className="h-4 w-px bg-slate-200 " />
                <span className="pr-1 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#475569] ">
                  Ready when you are.
                </span>
              </div>
            </div>
          </div>
        </div>
      </footer>

      <ResourcesModal
        open={resourcesOpen}
        onClose={() => setResourcesOpen(false)}
      />
    </>
  );
}
