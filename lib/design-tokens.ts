// ---------------------------------------------------------------------------
// Khushhi IVF CRM — design tokens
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
//   2. Exactly one saturated colour — the clinic's rose. Everything else is a
//      cool grey. Green and red appear only on deltas and statuses, never
//      as decoration.
//   3. Separation by space, not by line. Hairlines are faint enough to read
//      as a shadow; the grid does the work.
//   4. Every icon sits in its own soft chip — tinted rose, rounded.
//   5. Numbers are large, semibold and tightly tracked. Their labels are
//      small, grey and medium. The contrast between those two is the
//      entire typographic idea.
// ---------------------------------------------------------------------------

/* === Colour ============================================================== */

/**
 * Every neutral carries a trace of the brand's hue so it sits with it
 * rather than against it. These used to lean blue for the old brand; next
 * to rose that blue reads as a second colour, so the same trick is applied
 * in the new direction — barely a warm cast, never a pink surface.
 */
export const neutral = {
  /** The page. The app sheet floats on this. */
  canvas: "#EDE9EB",
  /** The app sheet, and cards drawn on it. */
  sheet: "#FFFFFF",
  /** A well inside a card: table headers, mini stat tiles, quiet rows. */
  sunken: "#FAF8F9",
  /** The hover state for a row or a quiet button. */
  hover: "#F6F2F4",
  /** Hairline divider. Barely there, by design. */
  line: "#F1ECEE",
  /** A border that has to be seen — inputs, outlined buttons. */
  lineStrong: "#E7E0E3",
  /** Inactive chart bars, progress tracks, skeletons. */
  track: "#F0EBED",
} as const;

export const ink = {
  /** Headings, numbers, anything that carries the meaning. */
  DEFAULT: "#1A1118",
  /** Body copy and secondary labels. */
  muted: "#6B6166",
  /** Captions, axis ticks, placeholder text. */
  faint: "#9C939A",
  /** On a rose or black fill. */
  inverse: "#FFFFFF",
} as const;

/**
 * The clinic's rose, taken from its own logo.
 *
 * The logo's ink is #E85878. That exact colour sits at 400 and nowhere
 * else, because it is a logo colour and not an interface colour: white
 * text on it clears only 3.4:1, which is fine for a printed mark and not
 * fine for a button. 500 is the working primary, walked down the same hue
 * until white reads on it at 4.6:1 — the contrast the old blue had. The
 * product is unmistakably in the logo's family without ever pretending a
 * brand colour is an accessible one.
 *
 * Ten steps, so gauges, gradients and stacked bars step through the family
 * instead of inventing colours at the call site.
 */
export const brand = {
  50: "#FFF1F5",
  100: "#FFE3EA",
  200: "#FDCCD9",
  300: "#FAA7BE",
  /** The logo's own ink. */
  400: "#E85878",
  500: "#D63463",
  600: "#BC2353",
  700: "#9C1D45",
  800: "#7E1B3A",
  900: "#641830",
} as const;

/**
 * Semantic colours. Tinted background, saturated dot, dark readable text.
 *
 * Green and amber are untouched — they sit a long way from rose, and the
 * logo carries a green of its own. Danger is the one that had to move: the
 * old #DC3545 was a pink-leaning red a few degrees off the new brand, and
 * a failed cycle must never read as a branded one. It is a true red now,
 * darker, with none of the brand's pink in it.
 */
export const semantic = {
  good: { 50: "#ECFDF3", 500: "#12A05C", 700: "#0B7544" },
  warn: { 50: "#FFFAEB", 500: "#D68A05", 700: "#9A6303" },
  bad: { 50: "#FDF2F2", 500: "#C62828", 700: "#8E1C1C" },
} as const;

/**
 * Stage colours for the pipeline.
 *
 * ONE rose ladder, light to dark, in journey order. The further an enquiry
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
 * Avatar fills. The rose family and the neutral inks, ordered so that
 * neighbours in a list never sit at the same weight. White initials need
 * about 4.5:1, which is what rules the lighter roses out.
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
  cursor: "rgba(214,52,99,0.07)",
  /**
   * Low → high ramp. Used by the arc gauge and anything that needs a
   * sequential scale. Deep rose first so the gauge reads clockwise.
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
 * Every shadow here is neutral grey and tight. No coloured glows: a rose
 * halo behind a rose card reads as decoration rather than elevation, and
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
