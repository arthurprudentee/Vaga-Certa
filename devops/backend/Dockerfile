FROM node:22-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .
# O prebuild gera o Prisma Client, que é compilado junto em dist/.
RUN npm run build

FROM node:22-alpine AS runner

WORKDIR /app
ENV NODE_ENV=production

COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --from=builder /app/dist ./dist
# Necessários para aplicar as migrations ao iniciar.
COPY prisma ./prisma
COPY prisma.config.ts ./

USER node
EXPOSE 3000

# Aplica migrations pendentes (seguro rodar sempre) e sobe a API.
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/main.js"]
