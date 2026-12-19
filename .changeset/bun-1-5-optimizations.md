---
"xiaofeng-blog": patch
---

Use more of Bun 1.5: Bun's React Compiler instead of oxc-transform-react, Bun.YAML instead of gray-matter, and a trimmed executable (91.5 MB → 72.9 MB). The server now loads the site into memory and sends brotli/gzip copies built at build time, with ETags and 304s; images and fonts use native Bun.serve static routes. CI deploys the executable it smoke-tested instead of rebuilding it on Fly.
