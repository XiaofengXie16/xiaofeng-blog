export function readProgress() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  return max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
}

/** Follows the window's scroll, at most once a frame. */
export function enhanceReadingProgress(bar: HTMLElement) {
  const fill = bar.firstElementChild as HTMLElement;
  let frame = 0;
  const update = () => {
    frame = 0;
    const progress = readProgress();
    fill.style.width = `${progress}%`;
    bar.setAttribute("aria-valuenow", String(Math.round(progress)));
  };
  const onScroll = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  update();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
}
