FROM node:22-slim

WORKDIR /app

RUN npm install --global pnpm@11.6.0

COPY . .

ARG VITE_GA_MEASUREMENT_ID

RUN env | grep '^VITE_' > .env 2>/dev/null || true

RUN pnpm install --frozen-lockfile
RUN pnpm run build:production

ENV NODE_ENV=production
ENV PORT=3000

EXPOSE 3000

CMD ["node", "--enable-source-maps", "./artifacts/api-server/dist/index.mjs"]
