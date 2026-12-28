# Packages Zuno's backend server (server/) into a reproducible Linux container.
# Note: static frontend serving and a multi-stage `prisma generate` step will be added before production deploy.
FROM node:24-alpine

WORKDIR /app

# Copy lockfile first so Docker caches dependencies when only server code changes.
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY server ./server

ENV NODE_ENV=production
ENV PORT=5281
EXPOSE 5281

# Run as the built-in non-root user instead of root.
USER node

CMD ["node", "server/index.ts"]
