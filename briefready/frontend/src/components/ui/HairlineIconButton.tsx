"use client";

import React from "react";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Pause,
  Play,
  X,
} from "lucide-react";
import clsx from "clsx";

export type HairlineIconKind =
  | "prev"
  | "next"
  | "close"
  | "play"
  | "pause"
  | "external";

interface HairlineIconButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  icon: HairlineIconKind;
  label: string;
  size?: "sm" | "md" | "lg";
  accent?: "ink" | "cobalt";
}

const SIZE_STYLES = {
  sm: "h-9 w-9",
  md: "h-10 w-10",
  lg: "h-11 w-11",
};

const ICON_SIZES = {
  sm: "h-3.5 w-3.5",
  md: "h-4 w-4",
  lg: "h-[17px] w-[17px]",
};

export function HairlineIconButton({
  icon,
  label,
  size = icon === "prev" || icon === "next" ? "lg" : "md",
  accent = "ink",
  className,
  type = "button",
  ...rest
}: HairlineIconButtonProps) {
  const iconCls = clsx(
    ICON_SIZES[size],
    "transition-transform duration-200 ease-out",
    icon === "prev" && "group-hover:-translate-x-[3px]",
    icon === "next" && "group-hover:translate-x-[3px]",
    icon === "close" && "group-hover:rotate-90",
    icon === "external" &&
      "group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
  );

  const renderIcon = () => {
    switch (icon) {
      case "prev":
        return <ArrowLeft strokeWidth={1.25} className={iconCls} />;
      case "next":
        return <ArrowRight strokeWidth={1.25} className={iconCls} />;
      case "close":
        return <X strokeWidth={1.25} className={iconCls} />;
      case "play":
        return <Play strokeWidth={1.25} className={clsx(iconCls, "ml-0.5")} />;
      case "pause":
        return <Pause strokeWidth={1.25} className={iconCls} />;
      case "external":
        return <ArrowUpRight strokeWidth={1.25} className={iconCls} />;
    }
  };

  return (
    <button
      type={type}
      aria-label={label}
      title={rest.title ?? label}
      className={clsx(
        "group inline-flex shrink-0 items-center justify-center rounded-full border border-slate-900/18 bg-transparent text-[#0F172A] transition-all duration-200 hover:bg-slate-900/[0.03] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2563EB]/45 disabled:cursor-not-allowed disabled:opacity-35",
        accent === "cobalt"
          ? "hover:border-[#2563EB] hover:text-[#2563EB]"
          : "hover:border-slate-900/45",
        SIZE_STYLES[size],
        className
      )}
      {...rest}
    >
      {renderIcon()}
    </button>
  );
}
