/**
 * Every React island on the site, by name. Pages are prerendered HTML; only
 * these components hydrate in the browser, each loading React (and its own
 * code) when it first nears the viewport. Each loader must resolve to the
 * export of the same name, which `island()` wraps for the server.
 */
export const islands = {
  HomeShelf: () => import("./HomeShelf").then((m) => m.HomeShelf),
  PostList: () => import("./PostList").then((m) => m.PostList),
  ReadingShelf: () => import("./ReadingShelf").then((m) => m.ReadingShelf),
  ToolGrid: () => import("./ToolGrid").then((m) => m.ToolGrid),
};

export type IslandName = keyof typeof islands;
