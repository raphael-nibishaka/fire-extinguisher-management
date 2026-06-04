FROM node:22-alpine
RUN apk add --no-cache openssl
WORKDIR /packages/shared
COPY packages/shared/package.json packages/shared/tsconfig.json ./
COPY packages/shared/src ./src
RUN npm install && npm run build
WORKDIR /app
COPY services/reporting-service/package.json ./
RUN npm install
COPY services/reporting-service/prisma ./prisma
COPY services/reporting-service/src ./src
RUN npx prisma generate
EXPOSE 3007
CMD ["sh", "-c", "npx prisma db push && npx tsx src/index.ts"]
