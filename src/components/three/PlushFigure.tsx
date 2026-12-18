import { useState, type ReactNode } from "react";
import { whenNearViewport } from "./viewport";

type Figure = "writer" | "builder" | "reader";

const loaders: Record<Figure, () => Promise<(canvas: HTMLCanvasElement) => () => void>> = {
  writer: () => import("./plushWriter").then((m) => m.mountPlushWriter),
  builder: () => import("./plushBuilder").then((m) => m.mountPlushBuilder),
  reader: () => import("./plushReader").then((m) => m.mountPlushReader),
};

/**
 * Load three.js only when the figure approaches the viewport. If WebGL
 * is unavailable, show the static fallback.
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
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");

  // The scene lives as long as the canvas does, and restarts if the figure changes.
  const mountScene = (canvas: HTMLCanvasElement) => {
    let cancelled = false;
    let cleanup: (() => void) | undefined;
    const stopObserving = whenNearViewport(canvas, () => {
      void loaders[figure]()
        .then((mount) => {
          if (cancelled) return;
          cleanup = mount(canvas);
          setState("ready");
        })
        .catch(() => {
          if (!cancelled) setState("failed");
        });
    });
    return () => {
      cancelled = true;
      stopObserving();
      cleanup?.();
    };
  };

  if (state === "failed") return fallback;
  return (
    <canvas
      ref={mountScene}
      aria-hidden="true"
      className={`transition-opacity duration-700 ${state === "ready" ? "opacity-100" : "opacity-0"} ${className ?? ""}`}
    />
  );
}
