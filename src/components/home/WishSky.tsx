import type { ReactNode } from "react";

/**
 * The home hero's sky. Clicking anywhere that isn't a link or button writes a
 * glowing handwritten "future" that drifts up into the clouds; enhanceWishSky.ts adds
 * that behavior in the browser, without React.
 */
export function WishSky({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <section data-wish-sky className={className}>
      {children}
    </section>
  );
}
