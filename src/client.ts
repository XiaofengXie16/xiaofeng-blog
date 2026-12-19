/**
 * The only script every page loads. Pages are prerendered, so this adds
 * behavior where it's needed: the ⌘K trigger everywhere, small enhancements
 * where their markers are, and React islands as they near the viewport.
 */
import { installCommandAgent } from "./components/CommandAgent/trigger";

installCommandAgent();

const sky = document.querySelector<HTMLElement>("[data-wish-sky]");
if (sky) void import("./components/home/enhanceWishSky").then((m) => m.enhanceWishSky(sky));

const canvases = document.querySelectorAll<HTMLCanvasElement>("canvas[data-plush]");
if (canvases.length)
  void import("./components/three/enhancePlush").then((m) => canvases.forEach(m.enhancePlush));

const bar = document.querySelector<HTMLElement>("[data-reading-progress]");
if (bar)
  void import("./components/blog/enhanceReadingProgress").then((m) =>
    m.enhanceReadingProgress(bar),
  );

// An island's wrapper is display: contents, so watch its children instead.
const islands = document.querySelectorAll<HTMLElement>("[data-island]");
if (islands.length) {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const island = entry.target.closest<HTMLElement>("[data-island]");
        if (!island || island.dataset["hydrating"]) continue;
        island.dataset["hydrating"] = "";
        for (const child of island.children) observer.unobserve(child);
        void import("./islands/hydrate").then((m) => m.hydrateIsland(island));
      }
    },
    { rootMargin: "200px" },
  );
  for (const island of islands) for (const child of island.children) observer.observe(child);
}
