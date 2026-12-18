import Image from "next/image";
import clsx from "clsx";

/**
 * The clinic's own logo, as it is drawn on khushhiivf.com.
 *
 * Two shapes. The lockup is the whole thing — hands, child, wordmark,
 * tagline — and it needs horizontal room to stay legible. The mark is the
 * hands alone, squared off, for the places that are a small square: a
 * collapsed sidebar, a tab icon, a chip.
 *
 * One finish, deliberately. This logo is detailed, lightly inked and
 * multi-coloured: the child reads as a child because it is green against
 * pink hands, and the hands read as hands because of gaps a few pixels
 * wide. Two things were tried against a saturated panel and both failed.
 * Putting it on a white card made the card the object. Knocking it out to
 * a white silhouette threw away the colour that separates the child from
 * the hands, and at the size it actually renders — around 40px tall, not
 * the 454px it is drawn at — the whole mark closed up into a blob.
 *
 * So there is no reversed version to reach for. Where the logo goes, the
 * surface is light: white, or the palest step of the brand rose. A surface
 * made of the logo's own colour is what lets it sit there as itself.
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
      className={clsx("select-none", className)}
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
