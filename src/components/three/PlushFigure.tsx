import type { ReactNode } from "react";

export type Figure = "writer" | "builder" | "reader";

/**
 * A canvas that enhancePlush.ts fills with a three.js figure once it nears the
 * viewport. The fallback figure waits in a template and replaces the canvas if
 * WebGL is unavailable.
 */
export function PlushFigure({
  figure,
  className,
  fallback,
}: {
  figure: Figure;
  className?: string;
  fallback: ReactNode;
}) {
  return (
    <>
      <canvas
        data-plush={figure}
        aria-hidden="true"
        className={`opacity-0 transition-opacity duration-700 ${className ?? ""}`}
      />
      <template>{fallback}</template>
    </>
  );
}
