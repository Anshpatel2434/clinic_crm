import Image from "next/image";
import clsx from "clsx";

/**
 * The clinic's own logo, as it is drawn on khushhiivf.com.
 *
 * Two shapes and two finishes.
 *
 * The shapes: the lockup is the whole thing — hands, child, wordmark,
 * tagline — and it needs horizontal room to stay legible. The mark is the
 * hands alone, squared off, for the places that are a small square: a
 * collapsed sidebar, a tab icon, a chip.
 *
 * The finishes: the logo in its own ink for light surfaces, and a white
 * knockout for the brand panel. The knockout is the logo's own silhouette
 * filled white — not a recolour of the artwork, which would be a different
 * logo. It survives the flattening because the child, the hands and the
 * symbols are separated by real gaps rather than by colour alone, so the
 * shape still reads as hands holding a child.
 *
 * The first attempt put the colour logo on a white card on the rose panel.
 * That is the correct treatment for print, where you cannot knock a logo
 * out of a colour you do not control. Here we control the colour, and a
 * white card on a coloured panel reads as a sticker someone left on it.
 */

const LOCKUP = { w: 454, h: 104, ink: "/brand/logo-full.png", white: "/brand/logo-full-white.png" };
const MARK = { w: 129, h: 129, ink: "/brand/logo-mark.png", white: "/brand/logo-mark-white.png" };

const ALT = "Khushhi IVF";

/**
 * The full lockup, sized by height so it never wraps or distorts.
 * `onBrand` picks the white knockout, for the rose panel and any other
 * saturated or dark surface.
 */
export function Logo({
  height = 34,
  onBrand = false,
  className,
}: {
  height?: number;
  onBrand?: boolean;
  className?: string;
}) {
  return (
    <Image
      src={onBrand ? LOCKUP.white : LOCKUP.ink}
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
export function LogoMark({
  size = 36,
  onBrand = false,
  className,
}: {
  size?: number;
  onBrand?: boolean;
  className?: string;
}) {
  return (
    <Image
      src={onBrand ? MARK.white : MARK.ink}
      alt={ALT}
      width={size}
      height={size}
      priority
      className={clsx("select-none", className)}
      style={{ height: size, width: size }}
    />
  );
}
