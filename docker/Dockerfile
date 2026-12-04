FROM node:22-alpine

RUN corepack enable

WORKDIR /app
COPY backend ./backend
COPY data ./data
COPY frontend ./frontend

WORKDIR /app/frontend
RUN pnpm install --frozen-lockfile && pnpm build

ENV NODE_ENV=production
ENV KISANVAANI_DATA_DIR=/app/data
EXPOSE 3000
CMD ["pnpm", "start", "--port", "3000"]
