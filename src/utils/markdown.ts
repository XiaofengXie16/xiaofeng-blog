import { Marked } from "marked";

const HTML_ESCAPES: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => HTML_ESCAPES[char] ?? char);

// Match the options previously passed to Bun.markdown.html:
//   autolinks      -> GFM autolink extension (on by default in `marked` with gfm:true)
//   hardSoftBreaks -> treat single newlines as <br>
const marked = new Marked({ gfm: true, breaks: true });

// Escape raw HTML at the parser level rather than stripping it afterwards with
// a blocklist of regexes. The renderer's `html` hook covers both block-level
// HTML and inline tags, so nothing authored in a post can emit live markup —
// a guarantee a post-hoc regex pass cannot make.
marked.use({
  renderer: {
    html({ text }) {
      return escapeHtml(text);
    },
  },
});

// `---` front matter at the very start of the file, closed by a `---` line.
const FRONT_MATTER = /^---\r?\n([\s\S]*?)\r?\n?^---[ \t]*(?:\r?\n|$)/m;

/** Splits off YAML front matter, parsed with Bun's built-in YAML parser. */
function matter(markdownText: string): { data: Record<string, unknown>; content: string } {
  const match = markdownText.startsWith("---") ? FRONT_MATTER.exec(markdownText) : null;
  if (!match || match.index !== 0) return { data: {}, content: markdownText };
  const data: unknown = Bun.YAML.parse(match[1] ?? "");
  return {
    data: data && typeof data === "object" && !Array.isArray(data) ? { ...data } : {},
    content: markdownText.slice(match[0].length),
  };
}

export const parseMarkdownWithPreview = (markdownText: string, previewLength = 200) => {
  const { data, content } = matter(markdownText);

  // Add newlines before headings for better spacing
  const formattedContent = content.replace(/^(#{1,6})\s/gm, "\n$1 ").replace(/\n\n\n+/g, "\n\n");

  const html = marked.parse(formattedContent, { async: false }) as string;

  const plainText = html.replace(/<[^>]+>/g, "");
  const preview =
    plainText.slice(0, previewLength) + (plainText.length > previewLength ? "..." : "");

  // Keep only the day from a full timestamp such as 2023-01-01T00:00:00.000Z.
  const processedData = { ...data };
  if (
    typeof processedData["date"] === "string" &&
    /^\d{4}-\d{2}-\d{2}T/.test(processedData["date"])
  ) {
    processedData["date"] = processedData["date"].slice(0, 10);
  }

  return {
    frontMatter: processedData,
    html,
    preview,
  };
};
