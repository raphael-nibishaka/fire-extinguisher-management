FROM node:22-alpine
RUN apk add --no-cache openssl
WORKDIR /packages/shared
COPY packages/shared/package.json packages/shared/tsconfig.json ./
COPY packages/shared/src ./src
RUN npm install && npm run build
WORKDIR /app
COPY services/user-service/package.json ./
RUN npm install
COPY services/user-service/tsconfig.json ./
COPY services/user-service/prisma ./prisma
COPY services/user-service/src ./src
RUN npx prisma generate && npm run build
EXPOSE 3002
CMD ["sh", "-c", "npx prisma db push && npx tsx prisma/seed.ts && node dist/index.js"]
