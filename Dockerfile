# ---- Stage 1: Install deps ----
FROM oven/bun:1 AS deps
WORKDIR /app
COPY package.json bun.lock ./
COPY apps/server/package.json apps/server/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/shared/package.json packages/shared/package.json
RUN bun install --frozen-lockfile

# ---- Stage 2: Build frontend ----
FROM oven/bun:1 AS web-build
WORKDIR /app
COPY --from=deps /app/node_modules node_modules
COPY --from=deps /app/apps/web/node_modules apps/web/node_modules
COPY --from=deps /app/apps/server/node_modules apps/server/node_modules
COPY --from=deps /app/packages/shared/node_modules packages/shared/node_modules
COPY . .
ARG VITE_API_URL=""
ARG VITE_SUPABASE_URL=""
ARG VITE_SUPABASE_ANON_KEY=""
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_SUPABASE_URL=$VITE_SUPABASE_URL
ENV VITE_SUPABASE_ANON_KEY=$VITE_SUPABASE_ANON_KEY
RUN bun run --filter questlog-web build

# ---- Stage 3: Production server ----
FROM oven/bun:1-slim AS production
WORKDIR /app

# Copy workspace structure for bun resolution
COPY package.json bun.lock ./
COPY apps/server/package.json apps/server/package.json
COPY packages/shared/package.json packages/shared/package.json

# Install prod deps only
RUN bun install --frozen-lockfile --production

# Copy server source + shared package
COPY packages/shared/ packages/shared/
COPY apps/server/ apps/server/

# Copy built frontend into server's static dir
COPY --from=web-build /app/apps/web/dist apps/web/dist

ENV NODE_ENV=production
ENV PORT=3000
EXPOSE 3000

CMD ["bun", "run", "apps/server/src/index.ts"]
