import { useState } from "react";
import type { BlogPostSummary } from "~/utils/blogData";
import { FilterPills } from "~/components/design/FilterPills";
import { Tag } from "~/components/design/Section";
import { formatPostDate } from "~/utils/format";
import { island } from "./island";

const ALL = "all";

/** What a list entry shows; the island's props are serialized into the page. */
export type PostListItem = Pick<BlogPostSummary, "slug" | "title" | "date" | "tags"> & {
  summary: string;
};

export const toPostListItem = (post: BlogPostSummary): PostListItem => ({
  slug: post.slug,
  title: post.title,
  tags: post.tags,
  summary: post.description ?? post.preview,
  ...(post.date !== undefined && { date: post.date }),
});

/** The blog index's topic filter and post list. */
export function PostList({ posts }: { posts: PostListItem[] }) {
  const [topic, setTopic] = useState<string>(ALL);

  const topics = [ALL, ...new Set(posts.flatMap((p) => p.tags))];
  const visible = topic === ALL ? posts : posts.filter((p) => p.tags.includes(topic));

  return (
    <div className="relative mx-auto flex max-w-[1240px] flex-col gap-9 px-5 sm:px-8">
      {topics.length > 1 && (
        <FilterPills
          label="Filter by topic"
          options={topics}
          value={topic}
          onChange={setTopic}
          optionLabel={(t) => (t === ALL ? "All posts" : t)}
        />
      )}

      <ol className="m-0 flex list-none flex-col gap-5 p-0">
        {visible.map((post, index) => (
          <li key={post.slug}>
            <a
              href={`/blog/${encodeURIComponent(post.slug)}`}
              className="glass grid grid-cols-[repeat(auto-fit,minmax(min(100%,280px),1fr))] gap-x-12 gap-y-6 rounded-[32px] p-8 text-ink no-underline transition-transform duration-300 hover:translate-x-1.5 sm:p-10"
            >
              <div className="flex flex-col gap-2.5">
                <span className="font-hand text-[26px] text-rust">
                  {String(index + 1).padStart(2, "0")}
                </span>
                {post.date && (
                  <time dateTime={post.date} className="text-sm text-muted">
                    {formatPostDate(post.date)}
                  </time>
                )}
              </div>
              <div className="flex min-w-0 flex-col gap-3.5 sm:col-span-2">
                <h2 className="m-0 text-[28px] leading-[1.1] font-medium tracking-[-0.03em] sm:text-4xl">
                  {post.title}
                </h2>
                <p className="m-0 font-serif text-xl leading-relaxed text-ink-soft">
                  {post.summary}
                </p>
                {post.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {post.tags.map((tag) => (
                      <Tag key={tag}>{tag}</Tag>
                    ))}
                  </div>
                )}
              </div>
            </a>
          </li>
        ))}
      </ol>

      {visible.length === 0 && (
        <p className="m-0 p-10 text-center font-hand text-3xl text-violet">
          nothing here yet — this future is still being written
        </p>
      )}
    </div>
  );
}

export const PostListIsland = island("PostList", PostList);
