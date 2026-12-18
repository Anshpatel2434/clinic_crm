import Image from "next/image";
import clsx from "clsx";

/**
 * The clinic's own logo, as it is drawn on khushhiivf.com.
 *
 * Two shapes, because one does not fit everywhere. The lockup is the whole
 * thing — hands, child, wordmark, tagline — and it needs horizontal room to
 * stay legible. The mark is the hands alone, squared off, for the places
 * that are a small square: a collapsed sidebar, a tab icon, a chip.
 *
 * The ink is pink, which is the one thing it does not share with the rest
 * of this interface. It is never recoloured and never sits directly on the
 * brand blue — on a blue panel it gets a white card to sit on, the way a
 * printed logo gets clear space. The interface stays blue; the logo stays
 * the clinic's.
 */

const LOCKUP = { src: "/brand/logo-full.png", w: 454, h: 104 };
const MARK = { src: "/brand/logo-mark.png", w: 129, h: 129 };

const ALT = "Khushhi IVF";

/** The full lockup, sized by height so it never wraps or distorts. */
export function Logo({ height = 34, className }: { height?: number; className?: string }) {
  return (
    <Image
      src={LOCKUP.src}
      alt={ALT}
      width={Math.round((height * LOCKUP.w) / LOCKUP.h)}
      height={height}
      priority
      className={clsx("h-auto w-auto select-none", className)}
      style={{ height, width: "auto" }}
    />
  );
}

/** The hands alone, for a square. */
export function LogoMark({ size = 36, className }: { size?: number; className?: string }) {
  return (
    <Image
      src={MARK.src}
      alt={ALT}
      width={size}
      height={size}
      priority
      className={clsx("select-none", className)}
      style={{ height: size, width: size }}
    />
  );
}

/**
 * The logo on a white card, for the blue panel on the sign-in screen.
 * Pink on blue is a poor read and a worse pairing; clear space fixes both.
 */
export function LogoCard({ height = 30, className }: { height?: number; className?: string }) {
  return (
    <span className={clsx("inline-flex items-center rounded-2xl bg-white px-4 py-3 shadow-pop", className)}>
      <Logo height={height} />
    </span>
  );
}
