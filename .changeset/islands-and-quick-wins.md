---
"xiaofeng-blog": patch
---

Hydrate only the interactive islands, so React loads on demand: the script every page loads drops from 86 KB to under 2 KB compressed. Images are content-hashed WebP cached for a year (456 KB → 278 KB), feeds are prerendered, the server no longer parses Markdown, and the VM drops to 256 MB.
