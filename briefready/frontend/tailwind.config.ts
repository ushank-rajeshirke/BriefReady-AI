import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        sapphire: {
          DEFAULT: "#1E3A8A",
          deep: "#13255B",
          soft: "#2747A3",
        },
        cobalt: {
          DEFAULT: "#2563EB",
          bright: "#2F6FF0",
        },
        cyanbrand: {
          DEFAULT: "#06B6D4",
          bright: "#22D3EE",
          deep: "#0891B2",
        },
        ice: {
          DEFAULT: "#F4F8FC",
          card: "#FFFFFF",
          border: "#D8E4F0",
        },
        ink: {
          DEFAULT: "#0F172A",
          soft: "#334155",
          muted: "#64748B",
        },
        void: {
          DEFAULT: "#080E1E",
          surface: "#0D162E",
          elevated: "#131F3F",
          border: "#1F2E54",
        },
        confirmed: {
          DEFAULT: "#059669",
          bg: "#ECFDF5",
        },
        unclear: {
          DEFAULT: "#D97706",
          bg: "#FFFBEB",
        },
        quarantine: {
          DEFAULT: "#E11D48",
          bg: "#FFF1F2",
        },
      },
      fontFamily: {
        display: ["var(--font-display)", "system-ui", "sans-serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      boxShadow: {
        glass: "0 12px 36px -10px rgba(19, 37, 91, 0.14), 0 1px 0 rgba(255,255,255,0.6) inset",
        card: "0 20px 50px -24px rgba(19, 37, 91, 0.18), 0 1px 2px rgba(15, 23, 42, 0.04)",
        glow: "0 0 0 1px rgba(6, 182, 212, 0.25), 0 16px 40px -12px rgba(37, 99, 235, 0.35)",
      },
    },
  },
  plugins: [],
};

export default config;
