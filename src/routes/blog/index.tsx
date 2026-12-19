import type { BlogPostSummary } from "~/utils/blogData";
import { pageMeta } from "~/constants/site";
import { Cloud, Grain } from "~/components/design/Atmosphere";
import { PageTitle } from "~/components/design/Section";
import { PostListIsland, toPostListItem } from "~/islands/PostList";

export const head = pageMeta({
  title: "Blog | Xiaofeng Xie",
  description:
    "Software engineering articles by Xiaofeng Xie on architecture, frontend systems, and developer tooling.",
  path: "/blog",
});

export function Posts({ posts }: { posts: BlogPostSummary[] }) {
  return (
    <>
      <section className="relative overflow-hidden bg-linear-to-b from-[#A3ADEC] via-[#D7C6E4] via-60% to-[#F5D2B5] pb-24">
        <Cloud
          style={{
            width: 520,
            height: 170,
            left: -60,
            top: 160,
            background: "#FBDCC0",
            opacity: 0.85,
          }}
        />
        <Cloud
          style={{
            width: 420,
            height: 150,
            right: -40,
            top: 90,
            background: "#FFE8D4",
            opacity: 0.75,
            animationDuration: "33s",
          }}
        />
        <Grain />
        <div className="relative z-[2] mx-auto max-w-[1240px] px-5 pt-44 sm:px-8">
          <PageTitle
            kicker="notes from the workbench"
            title="Writing"
            intro="Long-form notes on frontend architecture, micro-frontends and the tools I lean on every day."
          />
        </div>
      </section>

      <section className="relative overflow-hidden pt-14 pb-30">
        <svg
          viewBox="0 0 1440 900"
          preserveAspectRatio="none"
          className="absolute top-30 left-0 h-[900px] w-full"
          aria-hidden="true"
        >
          <path
            d="M1500 120 C 1120 260, 840 40, 520 260 S 80 520, -60 460"
            fill="none"
            stroke="#C9C4EE"
            strokeWidth="110"
            strokeLinecap="round"
            opacity=".3"
          />
          <path
            d="M1500 120 C 1120 260, 840 40, 520 260 S 80 520, -60 460"
            fill="none"
            stroke="#fff"
            strokeWidth="3"
          />
        </svg>
        <PostListIsland posts={posts.map(toPostListItem)} />
      </section>
    </>
  );
}
