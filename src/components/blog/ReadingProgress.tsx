import { useState } from "react";

function readProgress() {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  return max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
}

/** Thin sky-colored bar at the top of the window showing how far you've read. */
export function ReadingProgress() {
  const [progress, setProgress] = useState(0);

  // Follows the window's scroll for as long as the bar is mounted, at most once a frame.
  const followScroll = () => {
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        setProgress(readProgress());
      });
    };
    setProgress(readProgress());
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  };

  return (
    <div
      ref={followScroll}
      role="progressbar"
      aria-label="Reading progress"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(progress)}
      className="fixed inset-x-0 top-0 z-30 h-1 bg-ink/6"
    >
      <div
        className="h-1 bg-linear-to-r from-[#E88A4F] to-[#7B8BE8]"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}
