FROM node:22-alpine
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@9.0.0 --activate

COPY . .
RUN pnpm install --frozen-lockfile

ARG APP_TARGET
ENV APP_TARGET=${APP_TARGET}

# Build spécifique
RUN if [ "$APP_TARGET" = "server" ]; then pnpm --filter ./apps/server... build; else pnpm --filter ./apps/web... build; fi

# Expose selon l'app
EXPOSE 3000
EXPOSE 4000
EXPOSE 8080

# Start selon l'app
CMD if [ "$APP_TARGET" = "server" ]; then pnpm --filter ./apps/server... start; else pnpm --filter ./apps/web... start; fi
