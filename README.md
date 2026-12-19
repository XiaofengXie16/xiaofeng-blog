My blog: https://www.xiaofengxie.dev/

Built with React 19, Tailwind CSS v4 and three.js, on Bun 1.5.0. It deploys to Fly.io from `main`.

## Getting started

```sh
bun install
bun run dev     # http://localhost:3000
```

Run `bun fmt --check`, `bun lint --type-aware --max-warnings=0`, `bun check` and `bun test --coverage` before building. [AGENTS.md](AGENTS.md) has the full toolchain. Set `GROQ_API_KEY` to enable the ⌘K assistant's Ask AI mode.

## Production

```sh
bun run build
bun run test:build
bun run start
```

`Bun.build` bundles the client with React Compiler. The build renders each page to HTML and generates static file imports. Then `bun compile` produces `.output/blog`. Build on the target OS and CPU. The Fly Docker build produces the Linux executable and copies only that file into the runtime image. Set `PORT` to override port 3000.

Run `.output/blog --verify` to check embedded files and routes without opening a port. Navigation uses standard links. Development uses Bun watch mode, so refresh the browser after changes.

## Where things live

| Path                          | What                                                                        |
| ----------------------------- | --------------------------------------------------------------------------- |
| `src/routes/`                 | Page components, prerendered to static HTML by `scripts/build.tsx`          |
| `src/islands/`                | The interactive parts that hydrate with React, listed in `registry.ts`      |
| `src/client.ts`               | The one script every page loads: ⌘K, small enhancements, island hydration   |
| `src/blogs/`                  | Posts, as markdown with front matter                                        |
| `src/constants/`              | Site content and config: pages, books, tools, site URL and meta             |
| `src/components/design/`      | Shared UI: section headings, filter pills, the bookshelf, sky messages      |
| `src/components/three/`       | The plush 3D figures and the 3D bookshelf, loaded as they near the viewport |
| `src/components/figures/`     | SVG illustrations, also the fallbacks when WebGL is unavailable             |
| `src/components/CommandAgent` | The ⌘K palette: search over pages, tools and books, and Ask AI              |
| `src/server/`                 | Bun.serve handler, feeds (written at build time) and POST /api/ask          |
| `src/assets/images/`          | Images; `imageUrl()` (a Bun macro) gives their hashed WebP URLs             |
| `src/utils/`                  | Pure helpers (markdown, feeds, search, motion), unit-tested in `__tests__/` |

The canonical origin is `https://www.xiaofengxie.dev`. Override it with `PUBLIC_SITE_URL` at build time or `SITE_URL` at runtime.
