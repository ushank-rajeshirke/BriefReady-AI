"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import clsx from "clsx";
import { useSession } from "@/lib/sessionStore";

export function ToastContainer() {
  const { toasts, dismissToast } = useSession();

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed bottom-5 right-5 z-[90] flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className={clsx(
 "pointer-events-auto flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg backdrop-blur-md",
              toast.tone === "warning"
                ? "border-amber-300/60 bg-amber-50/95 text-amber-950 "
                : toast.tone === "info"
                  ? "border-blue-300/60 bg-white/95 text-[#0F172A] "
                  : "border-emerald-300/60 bg-emerald-50/95 text-emerald-950 "
            )}
          >
            {toast.tone === "warning" ? (
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 " />
            ) : toast.tone === "info" ? (
              <Info className="h-4 w-4 shrink-0 text-[#2563EB] " />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 " />
            )}
            <span className="flex-1">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="rounded-md p-0.5 opacity-60 transition hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
