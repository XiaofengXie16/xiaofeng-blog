import { GlobalRegistrator } from "@happy-dom/global-registrator";
import { afterAll, beforeAll, describe, expect, mock, test } from "bun:test";
import { renderToString } from "react-dom/server";
import type { ReactElement } from "react";
import { BOOKS } from "../constants/book";
import { TOOLS } from "../constants/tool";
import { PostListIsland } from "../islands/PostList";
import { ReadingShelfIsland } from "../islands/ReadingShelf";
import { ToolGridIsland } from "../islands/ToolGrid";
import { HomeShelfIsland } from "../islands/HomeShelf";
import { toPostListItem } from "../islands/PostList";
import { isToggleShortcut } from "../components/CommandAgent/shortcut";

// The 3D scene needs WebGL; these tests stand in for it.
type FakeScene = { onActivate?: (index: number) => void; highlighted: (number | null)[] };
let scene: "fails" | FakeScene = "fails";
void mock.module("../components/three/shelfScene", () => ({
  mountShelf3D: (_canvas: HTMLCanvasElement, options: { onActivate: (index: number) => void }) => {
    if (scene === "fails") throw new Error("WebGL unavailable");
    scene.onActivate = options.onActivate;
    const fake = scene;
    return { setHighlight: (i: number | null) => fake.highlighted.push(i), dispose: () => {} };
  },
}));

// A DOM for these tests only: hydrate each island's prerendered markup the way
// the browser does, then use it.
beforeAll(() => GlobalRegistrator.register());
afterAll(() => GlobalRegistrator.unregister());

const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

async function hydrate(element: ReactElement) {
  document.body.innerHTML = renderToString(element);
  const errors: unknown[] = [];
  const original = console.error;
  console.error = (...args: unknown[]) => errors.push(args);
  const { hydrateIsland } = await import("../islands/hydrate");
  await hydrateIsland(document.querySelector<HTMLElement>("[data-island]")!);
  await settle();
  console.error = original;
  expect(errors).toEqual([]);
  return document.body;
}

/** Reports every observed element as on screen and sized, so 3D scenes start. */
async function withVisibleCanvases<T>(run: () => Promise<T>) {
  const Observer = globalThis.IntersectionObserver;
  globalThis.IntersectionObserver = class {
    constructor(private callback: IntersectionObserverCallback) {}
    observe(target: Element) {
      Object.defineProperty(target, "clientWidth", { value: 800 });
      Object.defineProperty(target, "clientHeight", { value: 340 });
      this.callback([{ isIntersecting: true, target } as IntersectionObserverEntry], this as never);
    }
    disconnect() {}
    unobserve() {}
  } as unknown as typeof IntersectionObserver;
  try {
    return await run();
  } finally {
    globalThis.IntersectionObserver = Observer;
  }
}

const click = async (element: Element | null | undefined) => {
  (element as HTMLElement).click();
  await settle();
};

describe("island hydration", () => {
  test("the blog list filters by topic", async () => {
    const posts = [
      { slug: "a", title: "First", tags: ["x"], summary: "One" },
      { slug: "b", title: "Second", tags: ["y"], summary: "Two" },
    ];
    const body = await hydrate(<PostListIsland posts={posts} />);
    expect(body.querySelectorAll("ol > li")).toHaveLength(2);
    await click([...body.querySelectorAll("button")].find((b) => b.textContent === "y"));
    expect(body.querySelectorAll("ol > li")).toHaveLength(1);
    expect(body.querySelector("ol h2")?.textContent).toBe("Second");
  });

  test("the tool grid filters by category", async () => {
    const body = await hydrate(<ToolGridIsland />);
    expect(body.querySelectorAll("ul.grid > li")).toHaveLength(TOOLS.length);
    const pills = body.querySelectorAll('[role="group"] button');
    await click(pills[1]);
    expect(pills[1]?.getAttribute("aria-pressed")).toBe("true");
    const shown = body.querySelectorAll("ul.grid > li").length;
    expect(shown).toBeGreaterThan(0);
    expect(shown).toBeLessThan(TOOLS.length);
  });

  test("picking a book off the reading shelf shows it in the panel", async () => {
    const body = await hydrate(<ReadingShelfIsland />);
    expect(body.querySelector("h2")?.textContent).toBe(BOOKS[0]!.name);
    await click(body.querySelectorAll(".hidden.md\\:block button")[2]);
    expect(body.querySelector("h2")?.textContent).toBe(BOOKS[2]!.name);
    // The flat shelf (phones) picks too.
    await click(body.querySelectorAll(".md\\:hidden button")[4]);
    expect(body.querySelector("h2")?.textContent).toBe(BOOKS[4]!.name);
  });

  test("an empty blog list says so", async () => {
    const body = await hydrate(<PostListIsland posts={[]} />);
    expect(body.textContent).toContain("this future is still being written");
  });

  test("list entries keep only what the list shows", () => {
    const post = { slug: "a", title: "A", tags: [], preview: "p", filename: "a.md" };
    expect(toPostListItem(post)).toEqual({ slug: "a", title: "A", tags: [], summary: "p" });
    expect(toPostListItem({ ...post, description: "d", date: "2025-01-01" })).toEqual({
      slug: "a",
      title: "A",
      tags: [],
      summary: "d",
      date: "2025-01-01",
    });
  });

  test("the 3D shelf falls back to the flat one without WebGL", async () => {
    scene = "fails";
    const body = await withVisibleCanvases(() => hydrate(<HomeShelfIsland />));
    expect(body.querySelector("canvas")).toBeNull();
    expect(body.querySelectorAll(".book")).toHaveLength(BOOKS.length);
  });

  test("clicking a book in the 3D shelf picks it", async () => {
    const mounted: FakeScene = { highlighted: [] };
    scene = mounted;
    const body = await withVisibleCanvases(() => hydrate(<ReadingShelfIsland />));
    expect(body.querySelector("canvas")?.className).toContain("opacity-100");
    mounted.onActivate!(3);
    await settle();
    expect(body.querySelector("h2")?.textContent).toBe(BOOKS[3]!.name);

    // Hovering or focusing a label highlights its book; leaving clears it.
    const label = body.querySelectorAll(".hidden.md\\:block button")[1]!;
    for (const type of ["mouseover", "mouseout", "focusin", "focusout"])
      label.dispatchEvent(new Event(type, { bubbles: true }));
    expect(mounted.highlighted).toEqual([1, null, 1, null]);
  });

  test("Mod+K follows the platform", () => {
    const key = {
      key: "k",
      metaKey: true,
      ctrlKey: false,
      altKey: false,
      shiftKey: false,
      repeat: false,
    };
    Object.defineProperty(navigator, "platform", { value: "MacIntel", configurable: true });
    expect(isToggleShortcut(key)).toBe(true);
    Object.defineProperty(navigator, "platform", { value: "Linux x86_64", configurable: true });
    expect(isToggleShortcut(key)).toBe(false);
  });

  test("the home shelf links each label to its book", async () => {
    const body = await hydrate(<HomeShelfIsland />);
    const links = [...body.querySelectorAll<HTMLAnchorElement>(".hidden.md\\:block a")];
    expect(links.map((a) => a.getAttribute("href"))).toEqual(BOOKS.map((b) => b.link));
  });
});
