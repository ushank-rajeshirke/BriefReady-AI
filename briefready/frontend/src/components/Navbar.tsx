"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  LogOut,
  Menu,
  Pause,
  Play,
  X,
} from "lucide-react";
import clsx from "clsx";
import { BriefReadyLogo } from "./BriefReadyLogo";
import { ResourcesModal } from "./ResourcesModal";
import { useSession } from "@/lib/sessionStore";
import { useAuth } from "@/context/AuthContext";

const NAV_LINKS = [
  { href: "/#clarity-station", match: "/", label: "Product" },
  { href: "/scope-lock", match: "/scope-lock", label: "Scope Lock" },
  { href: "/use-cases", match: "/use-cases", label: "Use Cases" },
  { href: "/how-it-works", match: "/how-it-works", label: "How it Works" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { motionPaused, toggleMotionPaused, pushToast } = useSession();
  const { user, isHydrated, logout } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [resourcesOpen, setResourcesOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const isWorkspace = pathname.startsWith("/workspace");
  const isHome = pathname === "/";
  const isAppView = pathname.startsWith("/scope-lock");

  useEffect(() => {
    if (isWorkspace) return;
    const onScroll = () => setScrolled(window.scrollY > 28);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [isWorkspace]);

  useEffect(() => {
    setMobileOpen(false);
    setUserMenuOpen(false);
    setResourcesOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (isWorkspace || !userMenuOpen) return;
    const onClickOutside = (e: MouseEvent) => {
      if (
        userMenuRef.current &&
        !userMenuRef.current.contains(e.target as Node)
      ) {
        setUserMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setUserMenuOpen(false);
    };
    document.addEventListener("mousedown", onClickOutside);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClickOutside);
      window.removeEventListener("keydown", onKey);
    };
  }, [isWorkspace, userMenuOpen]);

  if (isWorkspace) {
    return null;
  }

  const handleSignOut = () => {
    logout();
    setUserMenuOpen(false);
    pushToast("Signed out of demo session.", "info");
    if (pathname === "/login") router.refresh();
  };

  const handlePauseToggle = () => {
    toggleMotionPaused();
    pushToast(
      motionPaused ? "Ambient 3D & motion resumed." : "Ambient motion paused.",
 "info"
    );
  };

  return (
    <>
    <header
      className={clsx(
 "fixed inset-x-0 top-0 z-50 w-full transition-all duration-300",
        scrolled || isAppView
          ? isHome
            ? "border-b border-[#1E3A8A]/10 bg-[#F4F8FC]/88 backdrop-blur-xl"
            : "border-b border-[#DEDAD0] bg-[#EFEDE7]/90 backdrop-blur-md"
          : "bg-transparent"
      )}
    >
      <div className="mx-auto flex h-[72px] w-full max-w-[1400px] items-center justify-between gap-4 px-5 sm:px-6 lg:px-10">
        {/* Zone 1 (Left): Finalized BriefReady. mark + back-to-home cue in app mode */}
        <div className="flex shrink-0 items-center gap-3">
          <Link
            href="/"
            className="group flex shrink-0 items-center gap-2 focus:outline-none"
            aria-label="BriefReady Home"
          >
            {isAppView && (
              <ArrowLeft className="h-3.5 w-3.5 text-[#64748B] transition group-hover:-translate-x-0.5 group-hover:text-[#1E3A8A] " />
            )}
            <BriefReadyLogo
              size="xs"
              variant="light"
              showWordmark
              animate={false}
            />
          </Link>

          {isAppView && (
            <>
              <span className="hidden h-4 w-px bg-[#1E3A8A]/15 sm:inline-block" />
              <span className="hidden rounded-full border border-[#06B6D4]/30 bg-[#ECFEFF]/90 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#0891B2] sm:inline-flex">
                {pathname.startsWith("/scope-lock") ? "Scope Lock App" : "Studio App"}
              </span>
            </>
          )}
        </div>

        {/* Zone 2 (Center): Airy unboxed single-row links */}
        <nav
          aria-label="Primary"
          className="hidden items-center gap-5 md:flex lg:gap-7"
        >
          {NAV_LINKS.map((link) => {
            const active =
              link.match === "/"
                ? pathname === "/"
                : pathname.startsWith(link.match);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={clsx(
 "group relative whitespace-nowrap py-1 text-[13.5px] font-medium transition-colors",
                  active
                    ? "text-[#0F172A] "
                    : "text-[#475569] hover:text-[#0F172A] "
                )}
              >
                {link.label}
                <span className="pointer-events-none absolute inset-x-0 -bottom-0.5 h-[1.5px] origin-left scale-x-0 rounded-full bg-gradient-to-r from-[#2563EB] to-[#06B6D4] transition-transform duration-200 group-hover:scale-x-100" />
                {active && (
                  <motion.span
                    layoutId="nav-underline"
                    transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    className="pointer-events-none absolute inset-x-0 -bottom-0.5 h-[1.5px] rounded-full bg-gradient-to-r from-[#1E3A8A] to-[#06B6D4] "
                  />
                )}
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => setResourcesOpen(true)}
            aria-haspopup="dialog"
            aria-expanded={resourcesOpen}
            className={clsx(
 "group relative whitespace-nowrap py-1 text-[13.5px] font-medium transition-colors focus:outline-none",
              resourcesOpen
                ? "text-[#0F172A] "
                : "text-[#475569] hover:text-[#0F172A] "
            )}
          >
            Resources
            <span
              className={clsx(
 "pointer-events-none absolute inset-x-0 -bottom-0.5 h-[1.5px] origin-left rounded-full bg-gradient-to-r from-[#2563EB] to-[#06B6D4] transition-transform duration-200",
                resourcesOpen ? "scale-x-100" : "scale-x-0 group-hover:scale-x-100"
              )}
            />
          </button>
        </nav>

        {/* Zone 3 (Right): Log in (or Avatar Dropdown) + Explore demo → + circular Pause/Play */}
        <div className="flex shrink-0 items-center gap-3 sm:gap-4">
          {/* Log in link OR signed-in avatar pill dropdown */}
          {isHydrated && user ? (
            <div ref={userMenuRef} className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => setUserMenuOpen((v) => !v)}
                aria-expanded={userMenuOpen}
                aria-haspopup="menu"
                className="inline-flex h-10 items-center gap-2 rounded-full border border-slate-200/90 bg-white/90 pl-1.5 pr-3 text-xs font-semibold text-[#0F172A] shadow-sm transition hover:border-[#2563EB]/45 "
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#1E3A8A] to-[#2563EB] font-mono text-[10px] font-bold text-white">
                  {user.initials}
                </span>
                <span className="max-w-[88px] truncate whitespace-nowrap">
                  {user.name.split(" ")[0]}
                </span>
              </button>

              <AnimatePresence>
                {userMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.96 }}
                    transition={{ duration: 0.16 }}
                    role="menu"
                    className="absolute right-0 top-12 z-50 w-56 overflow-hidden rounded-2xl border border-slate-200/90 bg-white/98 p-2 shadow-[0_20px_44px_-16px_rgba(15,23,42,0.22)] backdrop-blur-xl "
                  >
                    <div className="border-b border-slate-100 px-3 py-2.5 ">
                      <p className="truncate text-xs font-bold text-[#0F172A] ">
                        {user.name}
                      </p>
                      <p className="truncate font-mono text-[10px] text-[#64748B] ">
                        {user.email}
                      </p>
                    </div>
                    <div className="mt-1.5 space-y-1">
                      <Link
                        href="/workspace"
                        role="menuitem"
                        onClick={() => setUserMenuOpen(false)}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-[#334155] transition hover:bg-[#EFF6FF] hover:text-[#1E3A8A] "
                      >
                        Open Workspace
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleSignOut}
                        className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-rose-600 transition hover:bg-[#FFF1F2] "
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        Sign out
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <Link
              href="/login"
              className="group relative hidden shrink-0 whitespace-nowrap py-1 text-[13.5px] font-medium text-[#0F172A] transition-colors hover:text-[#2563EB] sm:inline-flex"
            >
              Log in
              <span className="pointer-events-none absolute inset-x-0 -bottom-0.5 h-[1.5px] origin-left scale-x-0 rounded-full bg-[#2563EB] transition-transform duration-200 group-hover:scale-x-100" />
            </Link>
          )}

          {/* Primary Royal Cobalt Pill CTA: Explore demo → */}
          <Link
            href="/workspace"
            className="group hidden h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#2563EB] px-5 text-[13px] font-semibold text-white shadow-[0_10px_24px_-10px_rgba(37,99,235,0.58)] transition hover:bg-[#1D4ED8] sm:inline-flex"
          >
            Explore demo
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>

          {/* Circular Play/Pause button matching exact CTA pill height (h-10 w-10) */}
          <button
            type="button"
            onClick={handlePauseToggle}
            title={motionPaused ? "Resume ambient loops" : "Pause ambient loops"}
            aria-label={motionPaused ? "Resume ambient loops" : "Pause ambient loops"}
            aria-pressed={motionPaused}
            className={clsx(
 "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition",
              motionPaused
                ? "border-[#06B6D4] bg-[#ECFEFF] text-[#0891B2] "
                : "border-[#0F172A]/16 bg-white/75 text-[#0F172A] hover:border-[#2563EB]/45 hover:bg-white "
            )}
          >
            {motionPaused ? (
              <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
            ) : (
              <Pause className="h-3.5 w-3.5 fill-current" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle navigation menu"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#0F172A]/15 bg-white/75 text-[#0F172A] md:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile sheet */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="border-b border-[#1E3A8A]/12 bg-[#F4F8FC]/96 px-5 pb-5 pt-2 backdrop-blur-xl md:hidden"
          >
            <div className="flex flex-col gap-1">
              {NAV_LINKS.map((link) => {
                const active =
                  link.match === "/"
                    ? pathname === "/"
                    : pathname.startsWith(link.match);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={clsx(
 "rounded-xl px-4 py-2.5 text-sm font-medium transition",
                      active
                        ? "bg-[#1E3A8A]/10 text-[#1E3A8A] "
                        : "text-[#334155] hover:bg-[#1E3A8A]/5 "
                    )}
                  >
                    {link.label}
                  </Link>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  setResourcesOpen(true);
                }}
                aria-haspopup="dialog"
                aria-expanded={resourcesOpen}
                className="rounded-xl px-4 py-2.5 text-left text-sm font-medium text-[#334155] transition hover:bg-[#1E3A8A]/5 "
              >
                Resources
              </button>
              <div className="mt-2 flex items-center gap-2">
                {isHydrated && user ? (
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="flex-1 rounded-full border border-rose-300/60 px-4 py-2.5 text-center text-sm font-semibold text-rose-600 "
                  >
                    Sign out ({user.initials})
                  </button>
                ) : (
                  <Link
                    href="/login"
                    className="flex-1 rounded-full border border-slate-200 px-4 py-2.5 text-center text-sm font-semibold text-[#0F172A] "
                  >
                    Log in
                  </Link>
                )}
                <Link
                  href="/workspace"
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1D4ED8]"
                >
                  Explore demo <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
    <ResourcesModal
      open={resourcesOpen}
      onClose={() => setResourcesOpen(false)}
    />
    </>
  );
}
