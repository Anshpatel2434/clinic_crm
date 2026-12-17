import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: "#EEF0F5",
        ink: {
          DEFAULT: "#0E1320",
          muted: "#5A6478",
          faint: "#8A93A6",
        },
        line: "#E6E9F0",
        brand: {
          50: "#EEF4FF",
          100: "#DCE8FF",
          200: "#BBD2FF",
          300: "#8FB5FF",
          400: "#5B8EFF",
          500: "#2E6BF6",
          600: "#1D54DC",
          700: "#1842AE",
          800: "#163888",
          900: "#15306E",
        },
        good: { 50: "#ECFDF4", 500: "#12A05C", 700: "#0B7544" },
        warn: { 50: "#FFF8EB", 500: "#D68A05", 700: "#9A6303" },
        bad: { 50: "#FEF2F2", 500: "#DC3545", 700: "#A61B28" },
      },
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      borderRadius: {
        xl: "0.875rem",
        "2xl": "1.125rem",
        "3xl": "1.5rem",
      },
      boxShadow: {
        card: "0 1px 2px rgba(14,19,32,0.04), 0 8px 24px -12px rgba(14,19,32,0.12)",
        pop: "0 8px 32px -8px rgba(14,19,32,0.18), 0 2px 8px rgba(14,19,32,0.06)",
        brand: "0 10px 24px -10px rgba(46,107,246,0.65)",
      },
      keyframes: {
        "fade-up": {
          from: { opacity: "0", transform: "translateY(6px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "slide-in": {
          from: { opacity: "0", transform: "translateX(16px)" },
          to: { opacity: "1", transform: "translateX(0)" },
        },
        loaderSweep: {
          "0%": { transform: "translateX(-110%)" },
          "100%": { transform: "translateX(320%)" },
        },
        pulseRing: {
          "0%": { boxShadow: "0 0 0 0 rgba(46,107,246,0.45)" },
          "70%": { boxShadow: "0 0 0 10px rgba(46,107,246,0)" },
          "100%": { boxShadow: "0 0 0 0 rgba(46,107,246,0)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.25s ease-out both",
        "slide-in": "slide-in 0.28s cubic-bezier(0.22,1,0.36,1) both",
        "pulse-ring": "pulseRing 2s ease-out infinite",
        "loader-sweep": "loaderSweep 1.1s cubic-bezier(0.65,0,0.35,1) infinite",
      },
    },
  },
  plugins: [],
};

export default config;
