"use client";

import React, { useId } from "react";
import clsx from "clsx";

export type LogoVariant = "light" | "dark" | "inverted";

interface BriefReadyLogoProps {
  /** "light" = dark wordmark on light bg, "dark" = white wordmark on dark bg, "inverted" = white/ice tile for sapphire closing band */
  variant?: LogoVariant;
  /** Size preset */
  size?: "xs" | "sm" | "md" | "lg" | "hero";
  /** Show wordmark beside tile */
  showWordmark?: boolean;
  /** Show cobalt-to-cyan tagline bar and "CLARITY BEFORE CREATION" */
  showTagline?: boolean;
  /** Play full intro sequence (change `replayKey` to replay!) */
  animate?: boolean;
  replayKey?: number;
  className?: string;
}

const SIZE_MAP = {
  xs: { tile: 30, word: "text-[18px]", gap: "gap-2.5", tag: "text-[8px]" },
  sm: { tile: 36, word: "text-[21px]", gap: "gap-2.5", tag: "text-[9px]" },
  md: { tile: 54, word: "text-[30px]", gap: "gap-3.5", tag: "text-[10px]" },
  lg: { tile: 96, word: "text-[46px]", gap: "gap-5", tag: "text-[11px]" },
  hero: { tile: 148, word: "text-[52px] sm:text-[64px]", gap: "gap-6", tag: "text-[11px]" },
};

export function BriefReadyLogo({
  variant = "light",
  size = "md",
  showWordmark = true,
  showTagline = false,
  animate = true,
  replayKey = 0,
  className,
}: BriefReadyLogoProps) {
  const uid = useId().replace(/:/g, "");
  const gradId = `br-tile-${uid}`;
  const badgeGradId = `br-badge-${uid}`;
  const clipId = `br-clip-${uid}`;
  const sheenId = `br-sheen-${uid}`;

  const cfg = SIZE_MAP[size];
  const isInverted = variant === "inverted";
  const isDarkTextBg = variant === "dark" || variant === "inverted";

  // Tile palette strictly from BriefReady finalized spec
  const tileStop0 = isInverted ? "#FFFFFF" : "#2F6FF0";
  const tileStop1 = isInverted ? "#EDF3FC" : "#1E3A8A";
  const tileStop2 = isInverted ? "#DCE8FA" : "#13255B";

  const docStroke = isInverted ? "#1E3A8A" : "#FFFFFF";
  const foldStroke = isInverted ? "#2563EB" : "#CFE2FF";
  const lineStroke = isInverted ? "#1E3A8A" : "#FFFFFF";
  const haloFill = isInverted ? "#E4EEFC" : "#162A64";

  const lettersBrief = ["B", "r", "i", "e", "f"];
  const lettersReady = ["R", "e", "a", "d", "y"];

  return (
    <div
      key={replayKey}
      className={clsx(
 "inline-flex items-center select-none",
        cfg.gap,
        animate ? "br-logo-animate" : "br-logo-static",
        className
      )}
    >
      <svg
        width={cfg.tile}
        height={cfg.tile}
        viewBox="0 0 200 200"
        fill="none"
        role="img"
        aria-label="BriefReady mark"
        className="shrink-0 overflow-visible"
        style={{
          filter: isInverted
            ? "drop-shadow(0 18px 34px rgba(8, 14, 30, 0.38))"
            : "drop-shadow(0 14px 28px rgba(19, 37, 91, 0.24))",
        }}
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={tileStop0} />
            <stop offset="52%" stopColor={tileStop1} />
            <stop offset="100%" stopColor={tileStop2} />
          </linearGradient>
          <linearGradient id={badgeGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#22D3EE" />
            <stop offset="100%" stopColor="#0891B2" />
          </linearGradient>
          <linearGradient id={sheenId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
            <stop offset="50%" stopColor={isInverted ? "#2563EB" : "#FFFFFF"} stopOpacity="0.9" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
          <clipPath id={clipId}>
            <rect x="8" y="8" width="184" height="184" rx="44" />
          </clipPath>
        </defs>

        <g className="br-tile-group">
          {/* Tile base */}
          <rect
            x="8"
            y="8"
            width="184"
            height="184"
            rx="44"
            fill={`url(#${gradId})`}
          />
          {/* Subtle inner rim */}
          <rect
            x="9.5"
            y="9.5"
            width="181"
            height="181"
            rx="42.5"
            stroke={isInverted ? "rgba(30,58,138,0.14)" : "rgba(255,255,255,0.18)"}
            strokeWidth="2"
          />

          {/* Periodic diagonal glass sheen sweep */}
          <g clipPath={`url(#${clipId})`}>
            <path
              className="br-sheen"
              d="M-30 0 L38 0 L158 200 L90 200 Z"
              fill={`url(#${sheenId})`}
            />
          </g>

          {/* Folded-corner document outline */}
          <path
            className="br-paper"
            d="M60 44 H119 L147 72 V149 A5 5 0 0 1 142 154 H60 A5 5 0 0 1 55 149 V49 A5 5 0 0 1 60 44 Z"
            stroke={docStroke}
            strokeWidth="8.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Flipping corner fold */}
          <g className="br-fold">
            <path
              d="M119 45 V72 H146"
              stroke={foldStroke}
              strokeWidth="7.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>

          {/* Three staggered brief lines */}
          <path
            className="br-line-1"
            d="M76 89 H120"
            stroke={lineStroke}
            strokeWidth="7.5"
            strokeLinecap="round"
          />
          <path
            className="br-line-2"
            d="M76 106 H116"
            stroke={lineStroke}
            strokeWidth="7.5"
            strokeLinecap="round"
            opacity="0.88"
          />
          <path
            className="br-line-3"
            d="M76 123 H98"
            stroke={lineStroke}
            strokeWidth="7.5"
            strokeLinecap="round"
            opacity="0.88"
          />

          {/* Traveling bright cyan drafting spark */}
          <g className="br-spark">
            <circle cx="76" cy="89" r="5.5" fill="#22D3EE" />
            <circle cx="76" cy="89" r="10" fill="#22D3EE" opacity="0.28" />
          </g>

          {/* Concentric cyan pulse rings */}
          <circle
            className="br-pulse-ring"
            cx="143"
            cy="143"
            r="24"
            stroke="#22D3EE"
            strokeWidth="2.5"
            fill="none"
          />
          <circle
            className="br-pulse-ring-2"
            cx="143"
            cy="143"
            r="24"
            stroke="#06B6D4"
            strokeWidth="1.8"
            fill="none"
          />

          {/* Cutout halo separating badge from document */}
          <circle cx="143" cy="143" r="30" fill={haloFill} />

          {/* Electric Cyan circular checkmark badge */}
          <g className="br-badge-group">
            <circle cx="143" cy="143" r="24" fill={`url(#${badgeGradId})`} />
            <path
              className="br-check"
              d="M132.5 143.5 L140 151 L154.5 135"
              stroke="#FFFFFF"
              strokeWidth="6.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        </g>
      </svg>

      {showWordmark && (
        <div className="flex flex-col">
          <span
            className={clsx(
 "font-display inline-flex items-baseline leading-none tracking-[-0.045em]",
              cfg.word
            )}
            aria-label="BriefReady."
          >
            <span
              className={clsx(
 "font-extrabold",
                isDarkTextBg ? "text-white" : "text-[#0F172A] "
              )}
            >
              {animate
                ? lettersBrief.map((ch, i) => (
                    <span key={`b-${i}`} className="inline-block overflow-hidden align-bottom">
                      <span
                        className="br-letter"
                        style={{ animationDelay: `${0.72 + i * 0.055}s` }}
                      >
                        {ch}
                      </span>
                    </span>
                  ))
                : "Brief"}
            </span>
            <span
              className={clsx(
 "font-semibold",
                isDarkTextBg ? "text-[#93C5FD]" : "text-[#2563EB] "
              )}
            >
              {animate
                ? lettersReady.map((ch, i) => (
                    <span key={`r-${i}`} className="inline-block overflow-hidden align-bottom">
                      <span
                        className="br-letter"
                        style={{ animationDelay: `${1.0 + i * 0.055}s` }}
                      >
                        {ch}
                      </span>
                    </span>
                  ))
                : "Ready"}
            </span>
            <span
              className={clsx(
 "font-extrabold",
                isDarkTextBg ? "text-[#22D3EE]" : "text-[#06B6D4]"
              )}
            >
              {animate ? (
                <span className="inline-block overflow-hidden align-bottom">
                  <span className="br-letter" style={{ animationDelay: "1.32s" }}>
                    .
                  </span>
                </span>
              ) : (
 "."
              )}
            </span>
          </span>

          {showTagline && (
            <div className="mt-2.5 flex flex-col gap-1.5">
              <span
                className={clsx(
 "br-tagline-bar h-[2px] w-full rounded-full",
                  isDarkTextBg
                    ? "bg-gradient-to-r from-[#60A5FA] via-[#22D3EE] to-transparent"
                    : "bg-gradient-to-r from-[#2563EB] via-[#06B6D4] to-transparent"
                )}
              />
              <span
                className={clsx(
 "br-tagline-text font-mono font-semibold uppercase tracking-[0.22em]",
                  cfg.tag,
                  isDarkTextBg ? "text-blue-200/80" : "text-[#64748B] "
                )}
              >
                Clarity before creation
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
