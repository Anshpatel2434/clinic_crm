// ---------------------------------------------------------------------------
// Khushi IVF CRM — design tokens
//
// One source of truth for the whole look. Tailwind reads this file
// (tailwind.config.ts imports it), globals.css mirrors it as CSS custom
// properties, and chart code imports the raw values directly — SVG and
// Recharts need hex strings, not class names.
//
// Change a colour here and it changes in all three places at once.
//
// ---------------------------------------------------------------------------
// The language, drawn from four reference dashboards:
//
//   1. A light grey page with the app floating on it as one white sheet,
//      corners generously rounded.
//   2. Exactly one saturated colour — a vivid blue. Everything else is a
//      cool grey. Green and red appear only on deltas and statuses, never
//      as decoration.
//   3. Separation by space, not by line. Hairlines are faint enough to read
//      as a shadow; the grid does the work.
//   4. Every icon sits in its own soft chip — tinted blue, rounded.
//   5. Numbers are large, semibold and tightly tracked. Their labels are
//      small, grey and medium. The contrast between those two is the
//      entire typographic idea.
// ---------------------------------------------------------------------------

/* === Colour ============================================================== */

/**
 * Cool greys. Every neutral is very slightly blue so it sits with the brand
 * rather than against it — a true neutral grey looks dirty next to this blue.
 */
export const neutral = {
  /** The page. The app sheet floats on this. */
  canvas: "#E8EAF1",
  /** The app sheet, and cards drawn on it. */
  sheet: "#FFFFFF",
  /** A well inside a card: table headers, mini stat tiles, quiet rows. */
  sunken: "#F7F8FA",
  /** The hover state for a row or a quiet button. */
  hover: "#F2F4F8",
  /** Hairline divider. Barely there, by design. */
  line: "#EEF0F4",
  /** A border that has to be seen — inputs, outlined buttons. */
  lineStrong: "#E3E7EE",
  /** Inactive chart bars, progress tracks, skeletons. */
  track: "#EDEFF3",
} as const;

export const ink = {
  /** Headings, numbers, anything that carries the meaning. */
  DEFAULT: "#101828",
  /** Body copy and secondary labels. */
  muted: "#667085",
  /** Captions, axis ticks, placeholder text. */
  faint: "#98A2B3",
  /** On a blue or black fill. */
  inverse: "#FFFFFF",
} as const;

/**
 * The brand blue. Eleven steps so gauges, gradients and stacked bars have
 * room to step through without inventing colours at the call site.
 * 500 is the primary — it is the blue in every reference.
 */
export const brand = {
  50: "#EFF5FF",
  100: "#DBE8FE",
  200: "#BFD6FE",
  300: "#93BBFD",
  400: "#609AFA",
  500: "#2E6BF6",
  600: "#1D54DC",
  700: "#1A44B0",
  800: "#1A3A8B",
  900: "#1B346E",
} as const;

/** Semantic colours. Tinted background, saturated dot, dark readable text. */
export const semantic = {
  good: { 50: "#ECFDF3", 500: "#12A05C", 700: "#0B7544" },
  warn: { 50: "#FFFAEB", 500: "#D68A05", 700: "#9A6303" },
  bad: { 50: "#FEF3F2", 500: "#DC3545", 700: "#A61B28" },
} as const;

/**
 * Stage colours for the pipeline.
 *
 * ONE blue ladder, light to dark, in journey order. The further an enquiry
 * has travelled, the heavier its colour — so a board or a badge reads as
 * progress without anyone learning a key, and the screen stays one family
 * instead of a bag of unrelated hues.
 *
 * Only the two ends break the ramp, and only because they are outcomes
 * rather than steps: treatment is the win, lost is over. Those are the
 * same green and grey used for every other status in the product.
 */
export const stage = {
  new: brand[200],
  followup: brand[300],
  counselling: brand[400],
  appointment: brand[500],
  visited: brand[700],
  treatment: semantic.good[500],
  lost: neutral.lineStrong,
} as const;

/**
 * Avatar fills. Blues and cool greys only, ordered so neighbours in a list
 * never sit at the same weight. White initials need about 4.5:1, which is
 * what rules the lighter blues out.
 */
export const avatarTone = [
  "bg-brand-600",
  "bg-ink",
  "bg-brand-800",
  "bg-ink-muted",
  "bg-brand-500",
  "bg-brand-900",
  "bg-brand-700",
] as const;

/* === Charts ============================================================== */

/**
 * Charts need hex, not classes. Keeping the palette here means a chart can
 * never drift from the UI around it.
 */
export const chart = {
  /** The series that matters. */
  primary: brand[500],
  /** The second series, or the same series in a quieter state. */
  secondary: brand[300],
  tertiary: brand[200],
  /** Bars and segments that are only there for context. */
  inactive: neutral.track,
  /** A bar the user has selected. */
  activeFill: brand[500],
  grid: "#E9EDF4",
  axis: ink.faint,
  /** Hover wash behind a bar. */
  cursor: "rgba(46,107,246,0.06)",
  /**
   * Low → high ramp. Used by the arc gauge and anything that needs a
   * sequential scale. Deep blue first so the gauge reads clockwise.
   */
  ramp: [brand[600], brand[500], brand[400], brand[300], brand[200], brand[100]],
} as const;

/* === Radius ============================================================== */

/**
 * The references are round. The app sheet is the roundest thing on screen,
 * then cards, then controls. Pills are fully round.
 */
export const radius = {
  xs: "0.375rem", // 6px  — chips, tiny tags
  sm: "0.5rem", //   8px  — inputs inside dense rows
  md: "0.625rem", // 10px — icon chips
  lg: "0.75rem", //  12px — inner wells
  xl: "0.875rem", // 14px — small cards
  "2xl": "1.125rem", // 18px — cards
  "3xl": "1.375rem", // 22px — big cards, modals
  "4xl": "1.75rem", // 28px — the app sheet
  "5xl": "2.25rem", // 36px
  full: "9999px",
} as const;

/* === Elevation =========================================================== */

/**
 * Cards sit on white, so they barely lift. The sheet lifts off the grey
 * page, and only popovers lift properly.
 *
 * Every shadow here is neutral grey and tight. No coloured glows: a blue
 * halo behind a blue card reads as decoration rather than elevation, and
 * it is the fastest way to make a careful interface look careless. A
 * surface that needs emphasis gets a flat fill, not a bloom.
 */
export const shadow = {
  xs: "0 1px 2px rgba(16,24,40,0.04)",
  card: "0 1px 2px rgba(16,24,40,0.04)",
  tile: "0 1px 2px rgba(16,24,40,0.05), 0 10px 20px -16px rgba(16,24,40,0.14)",
  pop: "0 10px 36px -10px rgba(16,24,40,0.20), 0 2px 8px rgba(16,24,40,0.06)",
  sheet: "0 1px 1px rgba(16,24,40,0.03), 0 24px 56px -28px rgba(16,24,40,0.22)",
} as const;

/* === Type ================================================================ */

/**
 * Two ideas only: the number is big, semibold and tight; its label is small,
 * grey and medium. Everything else is a step between those.
 * [size, lineHeight, letterSpacing, weight]
 */
export const type = {
  display: ["1.875rem", "2.25rem", "-0.03em", "600"], // 30 — page title
  h1: ["1.625rem", "2rem", "-0.022em", "600"], //          26
  h2: ["1.25rem", "1.625rem", "-0.02em", "600"], //        20 — section title
  h3: ["0.9375rem", "1.375rem", "-0.01em", "600"], //      15 — card title
  metricLg: ["2.125rem", "2.375rem", "-0.03em", "600"], // 34 — hero number
  metric: ["1.75rem", "2rem", "-0.03em", "600"], //        28 — KPI number
  metricSm: ["1.25rem", "1.5rem", "-0.02em", "600"], //    20 — mini stat
  body: ["0.84375rem", "1.25rem", "0", "400"], //          13.5
  label: ["0.8125rem", "1.125rem", "0", "500"], //         13
  caption: ["0.75rem", "1.0625rem", "0", "400"], //        12
  micro: ["0.6875rem", "1rem", "0.01em", "500"], //        11
  overline: ["0.65625rem", "0.875rem", "0.08em", "600"], //10.5 — "MORE"
} as const;

/* === Motion ============================================================== */

export const motion = {
  fast: "150ms",
  base: "220ms",
  slow: "400ms",
  /** Decelerate. Everything that enters uses this. */
  ease: "cubic-bezier(0.22, 1, 0.36, 1)",
} as const;

/* === Layout ============================================================== */

export const layout = {
  /** Gap between cards on every screen. */
  gutter: "1rem",
  /** Padding inside a card. */
  cardPad: "1.25rem",
  /** The sidebar. */
  sidebar: "248px",
  /** Content never gets wider than this. */
  maxWidth: "1480px",
} as const;

/* === Tailwind bridge ===================================================== */

/** Shaped the way tailwind.config.ts wants it. */
export const tailwindColors = {
  canvas: neutral.canvas,
  sheet: neutral.sheet,
  sunken: neutral.sunken,
  hover: neutral.hover,
  line: neutral.line,
  "line-strong": neutral.lineStrong,
  track: neutral.track,
  ink: {
    DEFAULT: ink.DEFAULT,
    muted: ink.muted,
    faint: ink.faint,
    inverse: ink.inverse,
  },
  brand,
  good: semantic.good,
  warn: semantic.warn,
  bad: semantic.bad,
  stage,
} as const;
