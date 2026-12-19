import { describe, expect, test } from "bun:test";
import { renderToString } from "react-dom/server";
import { islands } from "../islands/registry";
import { island } from "../islands/island";
import { isToggleShortcut } from "../components/CommandAgent/trigger";

describe("islands", () => {
  test.each(Object.entries(islands))("%s loads its component", async (_, load) => {
    expect(typeof (await load())).toBe("function");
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
