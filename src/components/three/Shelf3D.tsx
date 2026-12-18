import { useState } from "react";
import { Bookshelf, tagColor, type BookshelfProps } from "~/components/design/Bookshelf";
import { shortTitle } from "~/utils/format";
import type { ShelfHandle } from "./shelfScene";
import { whenNearViewport } from "./viewport";

const loadShelfScene = () => import("./shelfScene");

/**
 * The bookshelf in 3D from md up: real books on a soft ledge, with a row of
 * labels underneath that are the accessible links/buttons (focusing one pulls
 * its book out). Narrow screens, and browsers without WebGL, get the flat
 * scrolling shelf instead.
 */
export function Shelf3D(props: BookshelfProps) {
  const { books, tags } = props;
  const [scene, setScene] = useState<"loading" | "failed" | ShelfHandle>("loading");

  // The scene lives as long as the canvas does, and is rebuilt if the covers change.
  const covers = books.map((b) => b.icon).join("|");
  const mountScene = (canvas: HTMLCanvasElement) => {
    let cancelled = false;
    let handle: ShelfHandle | undefined;
    const stopObserving = whenNearViewport(canvas, () => {
      void loadShelfScene()
        .then(({ mountShelf3D }) => {
          if (cancelled) return;
          handle = mountShelf3D(canvas, {
            covers: covers.split("|"),
            // Clicking a book is clicking its label, which already opens or picks it.
            onActivate: (i) =>
              canvas.nextElementSibling?.children[i]
                ?.querySelector<HTMLElement>("a, button")
                ?.click(),
          });
          setScene(handle);
        })
        .catch(() => {
          if (!cancelled) setScene("failed");
        });
    });
    return () => {
      cancelled = true;
      stopObserving();
      handle?.dispose();
    };
  };

  if (scene === "failed") return <Bookshelf {...props} />;

  const ready = typeof scene === "object";
  const highlight = (i: number | null) => ready && scene.setHighlight(i);
  const labelClass =
    "group flex cursor-pointer flex-col items-center gap-1 rounded-2xl border-0 bg-transparent px-2 py-2 text-center font-sans text-ink no-underline transition-colors hover:bg-white/40";

  return (
    <>
      <div className="hidden md:block">
        <canvas
          ref={mountScene}
          aria-hidden="true"
          data-picked={props.mode === "select" ? props.picked : undefined}
          className={`block h-[340px] w-full transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}
        />
        <ul
          className="m-0 grid list-none gap-2 p-0"
          style={{ gridTemplateColumns: `repeat(${books.length}, minmax(0, 1fr))` }}
        >
          {books.map((book, i) => {
            const tag = tags?.[i % tags.length];
            const content = (
              <>
                {tag && (
                  <span className={`font-hand text-lg leading-none ${tagColor(i)}`}>{tag}</span>
                )}
                <span className="text-[15px] leading-snug font-medium group-aria-pressed:text-indigo-deep">
                  {shortTitle(book.name)}
                </span>
              </>
            );
            const events = {
              onMouseEnter: () => highlight(i),
              onMouseLeave: () => highlight(null),
              onFocus: () => highlight(i),
              onBlur: () => highlight(null),
            };
            return (
              <li key={book.name} className="flex justify-center">
                {props.mode === "link" ? (
                  <a
                    href={book.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={labelClass}
                    {...events}
                  >
                    {content}
                  </a>
                ) : (
                  <button
                    type="button"
                    aria-pressed={props.picked === i}
                    onClick={() => props.onPick(i)}
                    className={labelClass}
                    {...events}
                  >
                    {content}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </div>
      <div className="md:hidden">
        <Bookshelf {...props} />
      </div>
    </>
  );
}
