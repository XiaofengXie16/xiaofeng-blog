import type { Figure } from "./PlushFigure";
import { whenNearViewport } from "./viewport";

const loaders: Record<Figure, () => Promise<(canvas: HTMLCanvasElement) => () => void>> = {
  writer: () => import("./plushWriter").then((m) => m.mountPlushWriter),
  builder: () => import("./plushBuilder").then((m) => m.mountPlushBuilder),
  reader: () => import("./plushReader").then((m) => m.mountPlushReader),
};

/** Loads three.js only when the figure approaches the viewport, else shows the fallback. */
export function enhancePlush(canvas: HTMLCanvasElement) {
  const figure = canvas.dataset["plush"] as Figure;
  whenNearViewport(canvas, () => {
    void loaders[figure]()
      .then((mount) => {
        mount(canvas);
        canvas.classList.replace("opacity-0", "opacity-100");
      })
      .catch(() => {
        const fallback = canvas.nextElementSibling;
        if (fallback instanceof HTMLTemplateElement) canvas.replaceWith(fallback.content);
      });
  });
}
