<!--TOOLCHAIN START-->

# Toolchain

Use Bun 1.5.0 for all project commands. Bun.build bundles the client with React Compiler. scripts/build.tsx renders the pages and bun compile embeds them in the Bun.serve executable.

| Task              | Command             | Tool                                  |
| ----------------- | ------------------- | ------------------------------------- |
| Install           | `bun install`       | Bun (`bun.lock`)                      |
| Dev server        | `bun run dev`       | Bun.serve                             |
| Build + AOT       | `bun run build`     | Bun.build + bun compile               |
| Format            | `bun run format`    | `bun fmt` (Prettier-compatible)       |
| Lint              | `bun lint`          | Bun, type-aware (`.oxlintrc.json`)    |
| Type check        | `bun run typecheck` | `bun check`                           |
| Test              | `bun run test`      | `bun test` (config in `bunfig.toml`)  |
| CI                | GitHub Actions      | `.github/workflows/fly.yml`           |
| Local CI pipeline | `dagger call check` | Dagger module in `.dagger/`, optional |

- Run project scripts with `bun run <name>`. Avoid naming scripts after Bun commands such as `fmt`, `lint` or `check`: Bun runs a same-named script instead of the built-in command.
- Formatting settings live in `.prettierrc.json` and `.prettierignore`.
- Tests use Bun's native `import.meta.glob` for raw Markdown.
- After building, run `bun run test:build` to verify the standalone executable.

## Review Checklist

- [ ] Run `bun install` after pulling remote changes and before getting started.
- [ ] Run `bun run format`, `bun lint`, `bun run typecheck` and `bun run test` before committing (the pre-commit hook formats staged files and lints).
- [ ] For changes to the build or CI, keep `.github/workflows/fly.yml` and the `.dagger/` module running the same steps; `dagger call check` reproduces CI locally.

<!--TOOLCHAIN END-->

<!-- intent-skills:start -->

## Routing and deployment

Page data lives in `src/app.tsx`. Keep the route list in `scripts/build.tsx` in sync with the page components and verify the compiled handler after changing `src/server/http.ts`.

Pages are static HTML; only islands hydrate. To make something interactive, put it in `src/islands/` (wrap it with `island()` and add it to `registry.ts`), or, for small DOM behavior, add an enhancement that `src/client.ts` imports when its marker is on the page. Don't give a module a name that differs from another only by case (`wishSky.ts` next to `WishSky.tsx`): Bun resolves the import to the wrong file. Reference images with `imageUrl("file.png")` from `src/assets/images.ts`; the server binary can't import modules that use it, since `bun compile` disables macros.

<!-- intent-skills:end -->

<!-- polylane:start -->

## Investigating production with Polylane

[Polylane](https://polylane.com/?ref=github.onboarding-pr) is an AI production engineer: it watches deploys, telemetry, incidents, and the infrastructure this repository ships to, investigates problems as they happen, and proposes fixes as pull requests. It is connected to this repository and available to coding agents through the [Polylane MCP server](https://mcp.polylane.com/mcp).

- When a question involves production behaviour (an error, a spike, a deploy, a missing signal), query Polylane through its MCP tools before reasoning from the code alone.
- When debugging a failure, start from the incident or issue Polylane recorded: it carries the evidence an investigation already gathered.
- Polylane reviews pull requests in this repository against the live infrastructure. Read its review comment before merging changes that touch production paths.

<!-- polylane:end -->
