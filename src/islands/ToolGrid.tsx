import { useState } from "react";
import { TOOLS } from "~/constants/tool";
import { CATEGORY, type Category } from "~/constants/category";
import { FilterPills } from "~/components/design/FilterPills";
import { cycle } from "~/utils/array";
import { island } from "./island";

const ALL = "all";
type Filter = Category | typeof ALL;
// Short chip labels so every filter fits on one row; cards keep the full name.
// Typed by Category, so a new category can't ship without a label.
const SHORT_LABELS: Record<Filter, string> = {
  [ALL]: "All",
  [CATEGORY.DEVELOPMENT_TOOL]: "Dev tools",
  [CATEGORY.TERMINAL_UTILITY]: "Terminal",
  [CATEGORY.TERMINAL_THEME]: "Themes",
  [CATEGORY.CSS_FRAMEWORK]: "CSS",
  [CATEGORY.JAVASCRIPT_FRAMEWORK]: "JS frameworks",
  [CATEGORY.TEST_FRAMEWORK]: "Testing",
  [CATEGORY.JAVASCRIPT_RUNTIME]: "Runtimes",
  [CATEGORY.PRODUCTIVITY_TOOL]: "Productivity",
};

const TINTS = ["bg-cobalt/15", "bg-[#E88A4F]/20", "bg-[#7DA453]/25", "bg-[#9B8CDC]/25"] as const;

/** The toolkit page's category filter and tool cards. */
export function ToolGrid() {
  const [category, setCategory] = useState<Filter>(ALL);
  const categories = [...new Set(TOOLS.map((t) => t.category))];
  const visible = category === ALL ? TOOLS : TOOLS.filter((t) => t.category === category);

  return (
    <section className="mx-auto flex max-w-[1240px] flex-col gap-9 px-5 pt-10 pb-30 sm:px-8">
      <FilterPills
        label="Filter by category"
        options={[ALL, ...categories]}
        value={category}
        onChange={setCategory}
        optionLabel={(c) => SHORT_LABELS[c]}
        layout="scroll"
      />

      <ul className="m-0 grid list-none grid-cols-[repeat(auto-fill,minmax(min(100%,270px),1fr))] gap-5 p-0">
        {visible.map((tool) => (
          <li key={tool.name}>
            <a
              href={tool.link}
              target="_blank"
              rel="noopener noreferrer"
              className="glass flex h-full min-h-[190px] flex-col gap-3 rounded-[28px] p-6 text-ink no-underline transition-transform duration-300 hover:-translate-y-1 hover:-rotate-[0.4deg]"
            >
              <div className="flex items-center justify-between gap-3">
                <span
                  className={`flex h-12 w-12 items-center justify-center rounded-[14px] ${cycle(TINTS, categories.indexOf(tool.category))}`}
                >
                  <img
                    src={tool.icon}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="h-7 w-7 object-contain"
                  />
                </span>
                <span className="font-hand text-xl text-[#6A5B9A]">
                  {tool.category.toLowerCase()}
                </span>
              </div>
              <span className="text-[22px] font-medium tracking-[-0.02em]">{tool.name}</span>
              <span className="line-clamp-3 text-[15px] leading-normal text-ink-soft">
                {tool.description}
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

export const ToolGridIsland = island("ToolGrid", ToolGrid);
