import { pickFuture } from "~/utils/futures";

const WISH_LIFETIME_MS = 5600;
const MAX_WISHES = 10;

/**
 * Purely ornamental: clicking the sky writes a future at the pointer. There's
 * no keyboard equivalent on purpose; nothing here carries content.
 */
export function enhanceWishSky(sky: HTMLElement) {
  let lastText: string | undefined;
  const wishes: HTMLElement[] = [];

  sky.addEventListener("click", (event) => {
    // Links, buttons and the 3D figures (which have their own click) are left alone.
    if ((event.target as Element).closest("a, button, canvas")) return;
    const rect = sky.getBoundingClientRect();
    const left = `${event.clientX - rect.left}px`;
    const top = `${event.clientY - rect.top}px`;
    const text = pickFuture(lastText);
    lastText = text;

    const wish = document.createElement("span");
    wish.setAttribute("aria-hidden", "true");
    const label = document.createElement("span");
    label.className = "wish glow";
    label.textContent = text;
    const spark = document.createElement("span");
    spark.className = "wish-spark";
    for (const part of [label, spark]) Object.assign(part.style, { left, top });
    wish.append(label, spark);
    // Appended after the hero's content, so adding a wish never shifts it.
    sky.append(wish);

    wishes.push(wish);
    if (wishes.length > MAX_WISHES) wishes.shift()?.remove();
    window.setTimeout(() => {
      wish.remove();
      wishes.splice(wishes.indexOf(wish) >>> 0, 1);
    }, WISH_LIFETIME_MS);
  });
}
