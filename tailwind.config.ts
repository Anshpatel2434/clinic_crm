import type { Config } from "tailwindcss";
import { radius, shadow, tailwindColors, type as typeScale } from "./lib/design-tokens";

/** [size, lineHeight, letterSpacing, weight] → Tailwind's fontSize shape. */
type FontSizeValue = [string, { lineHeight: string; letterSpacing: string; fontWeight: string }];

const fontSize: Record<string, FontSizeValue> = Object.fromEntries(
  Object.entries(typeScale).map(([key, [size, lineHeight, letterSpacing, fontWeight]]) => [
    key,
    [size, { lineHeight, letterSpacing, fontWeight }] as FontSizeValue,
  ])
);

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: tailwindColors,
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      fontSize,
      borderRadius: radius,
      boxShadow: shadow,
      keyframes: {
        "fade-up": {
          from: { opacity: "0", transform: "translateY(6px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "slide-in": {
          from: { opacity: "0", transform: "translateX(16px)" },
          to: { opacity: "1", transform: "translateX(0)" },
        },
        "scale-in": {
          from: { opacity: "0", transform: "scale(0.97)" },
          to: { opacity: "1", transform: "scale(1)" },
        },
        loaderSweep: {
          "0%": { transform: "translateX(-110%)" },
          "100%": { transform: "translateX(320%)" },
        },
        grow: {
          from: { transform: "scaleY(0)" },
          to: { transform: "scaleY(1)" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.25s cubic-bezier(0.22,1,0.36,1) both",
        "slide-in": "slide-in 0.28s cubic-bezier(0.22,1,0.36,1) both",
        "scale-in": "scale-in 0.2s cubic-bezier(0.22,1,0.36,1) both",
        "loader-sweep": "loaderSweep 1.1s cubic-bezier(0.65,0,0.35,1) infinite",
      },
    },
  },
  plugins: [],
};

export default config;
