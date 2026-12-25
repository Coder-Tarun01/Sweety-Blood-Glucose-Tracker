# Build stage
FROM node:22-alpine AS builder
WORKDIR /app

# Build tools in case bcrypt needs to compile on this platform
RUN apk add --no-cache python3 make g++

COPY package.json package-lock.json ./
COPY server/package.json ./server/
COPY client/package.json ./client/
RUN npm ci --workspace=server

COPY server ./server
RUN npm run build --workspace=server

# Production runtime stage
FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production

COPY package.json package-lock.json ./
COPY server/package.json ./server/
COPY client/package.json ./client/
RUN apk add --no-cache python3 make g++ \
  && npm ci --omit=dev --workspace=server \
  && apk del python3 make g++

COPY --from=builder /app/server/dist ./server/dist

WORKDIR /app/server
EXPOSE 4000

HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=5 \
  CMD wget -qO- http://127.0.0.1:4000/api/health || exit 1

CMD ["node", "dist/index.js"]
