"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Eye, EyeOff, Loader2, Sparkles } from "lucide-react";
import clsx from "clsx";
import { BriefReadyLogo } from "@/components/BriefReadyLogo";
import { useAuth } from "@/context/AuthContext";
import { useSession } from "@/lib/sessionStore";

type AuthTab = "signin" | "signup";

export function AuthCard() {
  const router = useRouter();
  const { pushToast } = useSession();
  const { login, signup, loginWithGoogle, loginWithDemo } = useAuth();

  const [tab, setTab] = useState<AuthTab>("signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [forgotNotice, setForgotNotice] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<"submit" | "google" | "demo" | null>(
    null
  );

  const switchTab = (next: AuthTab) => {
    setTab(next);
    setError(null);
    setForgotNotice(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setForgotNotice(false);

    if (tab === "signup" && fullName.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid work email address.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setLoading("submit");
    try {
      if (tab === "signin") {
        const signed = await login(email, password, rememberMe);
        pushToast(`Welcome back, ${signed.name}.`, "success");
      } else {
        const created = await signup(fullName, email, password);
        pushToast(`Workspace created for ${created.name}.`, "success");
      }
      router.push("/workspace");
    } finally {
      setLoading(null);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setLoading("google");
    try {
      const signed = await loginWithGoogle();
      pushToast(`Signed in with Google as ${signed.name}.`, "success");
      router.push("/workspace");
    } finally {
      setLoading(null);
    }
  };

  const handleInstantDemo = async () => {
    setError(null);
    setTab("signin");
    setEmail("demo@briefready.app");
    setPassword("briefready-demo");
    setLoading("demo");
    try {
      const signed = await loginWithDemo();
      pushToast(`Demo session started — ${signed.name} (${signed.email}).`, "success");
      router.push("/workspace");
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="flex flex-col justify-between bg-white p-7 sm:p-10">
      <div>
        {/* Brand mark */}
        <BriefReadyLogo
          size="sm"
          variant="light"
          showWordmark
          animate={false}
        />

        {/* Sliding Segmented Tab Switcher */}
        <div className="mt-7 inline-flex w-full rounded-full border border-[#E2DFD7] bg-[#F5F3EE] p-1">
          {(
            [
              { id: "signin", label: "Sign in" },
              { id: "signup", label: "Create account" },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => switchTab(item.id)}
                className={clsx(
 "relative flex-1 rounded-full py-2 text-xs font-semibold transition-colors",
                  active
                    ? "text-[#0F172A] "
                    : "text-[#64748B] hover:text-[#0F172A] "
                )}
              >
                {active && (
                  <motion.span
                    layoutId="auth-tab-pill"
                    transition={{ type: "spring", stiffness: 420, damping: 32 }}
                    className="absolute inset-0 -z-10 rounded-full bg-white shadow-sm ring-1 ring-slate-200/80 "
                  />
                )}
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Eyebrow + Heading */}
        <div className="mt-6">
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#0891B2] ">
            Workspace Access
          </span>
          <AnimatePresence mode="wait">
            <motion.h1
              key={tab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="mt-1.5 font-display text-3xl font-extrabold tracking-[-0.04em] text-[#0F172A] "
            >
              {tab === "signin" ? "Welcome back." : "Start with clarity."}
            </motion.h1>
          </AnimatePresence>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5" noValidate>
          <AnimatePresence initial={false}>
            {tab === "signup" && (
              <motion.div
                key="field-name"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <label
                  htmlFor="auth-name"
                  className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#475569] "
                >
                  Full name
                </label>
                <input
                  id="auth-name"
                  type="text"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full rounded-xl border border-[#E2DFD7] bg-[#F8FBFF] px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] transition focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 "
                />
              </motion.div>
            )}
          </AnimatePresence>

          <div>
            <label
              htmlFor="auth-email"
              className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#475569] "
            >
              Work email
            </label>
            <input
              id="auth-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@studio.com"
              className="w-full rounded-xl border border-[#E2DFD7] bg-[#F8FBFF] px-3.5 py-2.5 text-sm text-[#0F172A] placeholder:text-[#94A3B8] transition focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 "
            />
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="mb-1.5 block font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#475569] "
            >
              Password
            </label>
            <div className="relative">
              <input
                id="auth-password"
                type={showPassword ? "text" : "password"}
                autoComplete={tab === "signin" ? "current-password" : "new-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-[#E2DFD7] bg-[#F8FBFF] px-3.5 py-2.5 pr-10 text-sm text-[#0F172A] placeholder:text-[#94A3B8] transition focus:border-[#2563EB] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 "
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#64748B] transition hover:text-[#0F172A] "
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {tab === "signin" && (
            <div className="flex items-center justify-between pt-0.5">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#475569] ">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-3.5 w-3.5 rounded border-slate-300 accent-[#2563EB]"
                />
                Remember me
              </label>
              <button
                type="button"
                onClick={() => setForgotNotice(true)}
                className="text-xs font-medium text-[#2563EB] transition hover:underline "
              >
                Forgot password?
              </button>
            </div>
          )}

          {forgotNotice && (
            <p className="rounded-xl border border-cyan-500/25 bg-[#ECFEFF] px-3 py-2 text-[11.5px] text-[#0E7490] ">
              In demo mode, use any email/password (6+ chars) or tap{" "}
              <strong>Try instant demo account</strong> below.
            </p>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-xl border border-rose-300/70 bg-[#FFF1F2] px-3 py-2 text-xs font-medium text-rose-700 "
            >
              {error}
            </p>
          )}

          {/* Primary Royal Cobalt Submit Pill */}
          <button
            type="submit"
            disabled={loading !== null}
            className="group mt-1 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#2563EB] px-5 py-3 text-[13.5px] font-semibold text-white shadow-[0_12px_28px_-10px_rgba(37,99,235,0.58)] transition hover:bg-[#1D4ED8] disabled:opacity-65"
          >
            {loading === "submit" ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {tab === "signin" ? "Signing in…" : "Creating account…"}
              </>
            ) : (
              <>
                {tab === "signin" ? "Sign in" : "Create account"}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </>
            )}
          </button>
        </form>

        {/* Subtle OR divider */}
        <div className="my-5 flex items-center gap-3">
          <span className="h-px flex-1 bg-slate-200 " />
          <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#94A3B8]">
            or
          </span>
          <span className="h-px flex-1 bg-slate-200 " />
        </div>

        {/* Secondary Auth Buttons */}
        <div className="space-y-2.5">
          <button
            type="button"
            disabled={loading !== null}
            onClick={handleGoogle}
            className="inline-flex w-full items-center justify-center gap-2.5 rounded-full border border-[#E2DFD7] bg-white px-4 py-2.5 text-[13px] font-semibold text-[#0F172A] transition hover:border-slate-300 hover:bg-[#F8FAFC] disabled:opacity-60 "
          >
            {loading === "google" ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#2563EB]" />
            ) : (
              <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                />
              </svg>
            )}
            Continue with Google
          </button>

          <button
            type="button"
            disabled={loading !== null}
            onClick={handleInstantDemo}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#06B6D4]/45 bg-[#ECFEFF]/85 px-4 py-2.5 text-[13px] font-semibold text-[#0891B2] transition hover:border-[#06B6D4] hover:bg-[#CFFAFE]/90 disabled:opacity-60 "
          >
            {loading === "demo" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            Try instant demo account
          </button>
        </div>
      </div>

      {/* Calm Footnote */}
      <p className="mt-6 text-center font-mono text-[10px] leading-relaxed text-[#64748B] ">
        Demo mode saves your session locally in your browser. Zero backend setup required.
      </p>
    </div>
  );
}
