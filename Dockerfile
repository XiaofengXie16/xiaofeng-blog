# syntax=docker/dockerfile:1
ARG BUN_VERSION=1.5.0
FROM oven/bun:${BUN_VERSION}-slim AS build
WORKDIR /app
COPY package.json bun.lock ./
RUN --mount=type=cache,target=/root/.bun/install/cache \
    bun install --frozen-lockfile
COPY . .
# Compile on the deployment platform. Bun embeds the pages and public assets.
RUN bun run build

FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=build /app/.output/blog /app/blog
ENV NODE_ENV=production PORT=3000 HOST=0.0.0.0
EXPOSE 3000
USER 65532:65532
CMD ["/app/blog"]
