import { describe, expect, test } from "bun:test";
import { renderToString } from "react-dom/server";
import { islands } from "../islands/registry";
import { island } from "../islands/island";
import { isToggleShortcut } from "../components/CommandAgent/shortcut";
import { HomeShelfIsland } from "../islands/HomeShelf";
import { PostListIsland } from "../islands/PostList";
import { ReadingShelfIsland } from "../islands/ReadingShelf";
import { ToolGridIsland } from "../islands/ToolGrid";
import { BOOKS } from "../constants/book";
import { TOOLS } from "../constants/tool";

describe("islands", () => {
  test.each(Object.entries(islands))("%s loads its component", async (_, load) => {
    expect(typeof (await load())).toBe("function");
  });

  test("the blog list prerenders every post, filter and its props", () => {
    const posts = [
      { slug: "a", title: "First", tags: ["x"], summary: "One", date: "2025-10-13" },
      { slug: "b", title: "Second", tags: ["y"], summary: "Two" },
    ];
    const html = renderToString(<PostListIsland posts={posts} />);
    expect(html).toContain('data-island="PostList"');
    expect(html).toContain('href="/blog/a"');
    expect(html).toContain("Oct 13, 2025");
    expect(html).toContain('aria-pressed="true"');
    expect(html.match(/<li/g)).toHaveLength(2);
  });

  test("the tool grid prerenders every tool with its hashed icon", () => {
    const html = renderToString(<ToolGridIsland />);
    expect(html).toContain('data-island="ToolGrid"');
    expect(html.match(/<li/g)).toHaveLength(TOOLS.length);
    expect(html).toMatch(/src="\/images\/[\w-]+-\w+\.(webp|svg)"/);
  });

  test("the shelves prerender every book, with the first one picked", () => {
    const home = renderToString(<HomeShelfIsland />);
    for (const book of BOOKS) expect(home).toContain(book.link.replaceAll("&", "&amp;"));
    const reading = renderToString(<ReadingShelfIsland />);
    expect(reading).toContain(`<h2 class="m-0 text-3xl`);
    expect(reading).toContain(BOOKS[0]!.name.replaceAll("'", "&#x27;"));
  });

  test("marks the prerendered markup with its name and props", () => {
    const Hello = island("PostList", ({ name }: { name: string }) => <p>hi {name}</p>);
    const html = renderToString(<Hello name={`"<b>"`} />);
    expect(html).toStartWith('<div data-island="PostList" data-props="');
    expect(html).toContain("display:contents");
    const props = /data-props="([^"]*)"/.exec(html)![1]!.replaceAll("&quot;", '"');
    expect(JSON.parse(props.replaceAll("&lt;", "<").replaceAll("&gt;", ">"))).toEqual({
      name: '"<b>"',
    });
  });
});

describe("⌘K shortcut", () => {
  const key = (init: Partial<Parameters<typeof isToggleShortcut>[0]>) => ({
    key: "k",
    metaKey: false,
    ctrlKey: false,
    altKey: false,
    shiftKey: false,
    repeat: false,
    ...init,
  });

  test("uses ⌘ on Apple devices and Ctrl elsewhere", () => {
    expect(isToggleShortcut(key({ metaKey: true }), true)).toBe(true);
    expect(isToggleShortcut(key({ ctrlKey: true }), true)).toBe(false);
    expect(isToggleShortcut(key({ ctrlKey: true }), false)).toBe(true);
    expect(isToggleShortcut(key({ metaKey: true }), false)).toBe(false);
  });

  test("ignores held keys, other modifiers and other letters", () => {
    expect(isToggleShortcut(key({ metaKey: true, repeat: true }), true)).toBe(false);
    expect(isToggleShortcut(key({ metaKey: true, shiftKey: true }), true)).toBe(false);
    expect(isToggleShortcut(key({ metaKey: true, key: "K" }), true)).toBe(true);
    expect(isToggleShortcut(key({ metaKey: true, key: "j" }), true)).toBe(false);
  });
});

describe("section headings", () => {
  test("render their kicker, title, intro and link", async () => {
    const { ArrowRight, PageTitle, SectionHeading, Tag } =
      await import("../components/design/Section");
    const html = renderToString(
      <>
        <SectionHeading kicker="k" title="T" link={{ to: "/blog", label: "All" }} />
        <PageTitle kicker="pk" title="PT" intro="hello" />
        <Tag>tag</Tag>
        <ArrowRight size={20} />
      </>,
    );
    for (const text of ['href="/blog"', ">All", ">PT<", ">hello<", ">tag<", 'width="20"'])
      expect(html).toContain(text);
  });
});
