import { Layout } from "./components/Layout/Layout";
import { NotFound } from "./components/NotFound";
import { Index } from "./routes/index";
import { Posts } from "./routes/blog/index";
import { BlogPost, PostNotFound } from "./routes/blog/$slug";
import { Tool } from "./routes/tool";
import { ReadingList } from "./routes/reading-list.index";
import type { BlogPost as Article, BlogPostSummary } from "./utils/blogData";

export type PageData =
  | { path: "/" | "/blog"; posts: BlogPostSummary[] }
  | { path: `/blog/${string}`; post: Article }
  | { path: "/tool" | "/reading-list" | "/404" | "/missing-post" };

function Page({ page }: { page: PageData }) {
  if ("post" in page) return <BlogPost post={page.post} />;
  switch (page.path) {
    case "/":
      return <Index posts={page.posts} />;
    case "/blog":
      return <Posts posts={page.posts} />;
    case "/tool":
      return <Tool />;
    case "/reading-list":
      return <ReadingList />;
    case "/missing-post":
      return <PostNotFound />;
    default:
      return <NotFound />;
  }
}

export function App({ page }: { page: PageData }) {
  return (
    <Layout path={page.path}>
      <Page page={page} />
    </Layout>
  );
}
