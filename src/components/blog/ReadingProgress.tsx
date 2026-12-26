/** Thin sky-colored bar at the top of the window; enhanceReadingProgress.ts moves it. */
export function ReadingProgress() {
  return (
    <div
      data-reading-progress
      role="progressbar"
      aria-label="Reading progress"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={0}
      className="fixed inset-x-0 top-0 z-30 h-1 bg-ink/6"
    >
      <div className="h-1 w-0 bg-linear-to-r from-[#E88A4F] to-[#7B8BE8]" />
    </div>
  );
}
