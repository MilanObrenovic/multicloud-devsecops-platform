# syntax=docker/dockerfile:1

# Base images are pinned by digest; Dependabot proposes updates.
ARG BUN_IMAGE=oven/bun:1.4.5-debian@sha256:3dddea58e1f8f2240eca906b023fedb944f9a8352515a35309fd0c879fe00aaa
ARG NODE_IMAGE=node:26-trixie-slim@sha256:d1bc497dd8ceb2b022365a924f667bca16d1cfe64079911ede70f426a8346818
ARG RUNTIME_IMAGE=gcr.io/distroless/nodejs26-debian13:nonroot@sha256:98f3e55809fbef854a14bbcfc7a83e70906ff818643b60ff1c997a1c9ff49ac9

FROM ${BUN_IMAGE} AS bun

# Install dependencies with Bun, exactly as locked.
FROM ${NODE_IMAGE} AS deps
WORKDIR /app
COPY --from=bun /usr/local/bin/bun /usr/local/bin/bun
COPY package.json bun.lock ./
RUN --mount=type=cache,target=/root/.bun/install/cache \
    bun install --frozen-lockfile

# Build the standalone Next.js server on Node.js, the production runtime.
FROM deps AS build
ENV NEXT_TELEMETRY_DISABLED=1
COPY . .
RUN bun run build \
 && mkdir -p /out/cache

# Distroless runtime: no shell or package manager, runs as the nonroot user (65532).
FROM ${RUNTIME_IMAGE} AS runtime
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    HOSTNAME=0.0.0.0 \
    PORT=3000
# Application files stay owned by root, so the process cannot modify them.
# The build script copies static assets into the standalone folder.
COPY --from=build /app/.next/standalone ./
# The only writable path: Next.js's runtime cache (an emptyDir in Kubernetes).
COPY --from=build --chown=65532:65532 /out/cache ./.next/cache
USER 65532:65532
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD ["/nodejs/bin/node", "-e", "fetch('http://127.0.0.1:3000/api/health/live').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["server.js"]
