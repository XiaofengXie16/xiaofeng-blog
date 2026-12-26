import { BOOKS } from "~/constants/book";
import { pageMeta } from "~/constants/site";
import { Grain } from "~/components/design/Atmosphere";
import { PageTitle } from "~/components/design/Section";
import { ReadingShelfIsland } from "~/islands/ReadingShelf";

export const head = pageMeta({
  title: "Reading List | Xiaofeng Xie",
  description:
    "Books on software design, engineering leadership, and systems that Xiaofeng Xie recommends.",
  path: "/reading-list",
});

const UPPER_RIBBON = "M-80 640 C 260 520, 520 760, 820 620 S 1300 460, 1540 560";
const LOWER_RIBBON = "M-80 1180 C 300 1040, 640 1300, 980 1120 S 1360 980, 1540 1060";

export function ReadingList() {
  return (
    <div className="relative overflow-hidden bg-linear-to-b from-[#F3D9C6] via-[#EADCEB] via-35% to-[#B9C0EE]">
      <svg
        viewBox="0 0 1440 1500"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        <path
          d={UPPER_RIBBON}
          fill="none"
          stroke="#fff"
          strokeWidth="120"
          strokeLinecap="round"
          opacity=".38"
        />
        <path d={UPPER_RIBBON} fill="none" stroke="#fff" strokeWidth="3" opacity=".9" />
        <path
          d={LOWER_RIBBON}
          fill="none"
          stroke="#D9C2EE"
          strokeWidth="140"
          strokeLinecap="round"
          opacity=".45"
        />
        <path d={LOWER_RIBBON} fill="none" stroke="#fff" strokeWidth="3" opacity=".8" />
      </svg>
      <Grain />

      <div className="relative z-[2] mx-auto flex max-w-[1240px] flex-col gap-14 px-5 pt-44 pb-30 sm:px-8">
        <PageTitle
          kicker="books that changed how I build"
          kickerClass="text-rust"
          title="Reading list"
          intro={`${BOOKS.length} books I keep recommending. Pick one off the shelf.`}
        />

        <ReadingShelfIsland />
      </div>
    </div>
  );
}
