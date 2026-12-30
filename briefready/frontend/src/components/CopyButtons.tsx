"use client";

import React, { useState } from "react";
import { Check, Copy } from "lucide-react";
import clsx from "clsx";
import { useSession } from "@/lib/sessionStore";

interface CopyButtonProps {
  text: string;
  label: string;
  toastMessage?: string;
  variant?: "primary" | "secondary";
  className?: string;
}

export function CopyButton({
  text,
  label,
  toastMessage,
  variant = "secondary",
  className,
}: CopyButtonProps) {
  const { pushToast } = useSession();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback for restricted clipboard contexts
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(true);
    pushToast(toastMessage ?? `${label} copied to clipboard.`, "success");
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={clsx(
 "inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition",
        variant === "primary"
          ? "bg-[#1E3A8A] text-white hover:bg-[#2563EB]"
          : "border border-[#1E3A8A]/18 bg-white text-[#0F172A] hover:border-[#2563EB] hover:text-[#1E3A8A] ",
        className
      )}
    >
      {copied ? (
        <Check className="h-3.5 w-3.5 text-emerald-500" />
      ) : (
        <Copy className="h-3.5 w-3.5" />
      )}
      {copied ? "Copied" : label}
    </button>
  );
}
