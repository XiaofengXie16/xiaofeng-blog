import { useState } from "react";
import { BOOKS, BOOK_TAGS } from "~/constants/book";
import { Shelf3D } from "~/components/three/Shelf3D";
import { shortTitle } from "~/utils/format";
import { island } from "./island";

/** The reading list's shelf and the panel for the book picked off it. */
export function ReadingShelf() {
  const [picked, setPicked] = useState(0);
  const current = BOOKS[picked] ?? BOOKS[0];

  return (
    <>
      <Shelf3D mode="select" books={BOOKS} tags={BOOK_TAGS} picked={picked} onPick={setPicked} />

      <div
        className="glass flex flex-wrap items-center gap-x-12 gap-y-8 rounded-[36px] p-8 sm:p-10"
        aria-live="polite"
      >
        <img
          src={current.icon}
          alt={`Cover of ${shortTitle(current.name)}`}
          className="h-36 w-24 rounded-lg object-cover shadow-lg"
        />
        <div className="flex min-w-0 flex-[999_1_360px] flex-col gap-3">
          <span className="font-hand text-[26px] text-violet">on the shelf</span>
          <h2 className="m-0 text-3xl leading-[1.1] font-medium tracking-[-0.03em] sm:text-[40px]">
            {current.name}
          </h2>
        </div>
        <a
          href={current.link}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[52px] flex-none items-center gap-2.5 rounded-full bg-ink px-6 font-medium text-white no-underline hover:bg-indigo-deep"
        >
          Visit the book
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M7 17 17 7M9 7h8v8" />
          </svg>
        </a>
      </div>
    </>
  );
}

export const ReadingShelfIsland = island("ReadingShelf", ReadingShelf);
