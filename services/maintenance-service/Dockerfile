FROM node:22-alpine
RUN apk add --no-cache openssl
WORKDIR /packages/shared
COPY packages/shared/package.json packages/shared/tsconfig.json ./
COPY packages/shared/src ./src
RUN npm install && npm run build
WORKDIR /app
COPY services/maintenance-service/package.json ./
RUN npm install
COPY services/maintenance-service/prisma ./prisma
COPY services/maintenance-service/src ./src
RUN npx prisma generate
EXPOSE 3005
CMD ["sh", "-c", "npx prisma db push && npx tsx src/index.ts"]
