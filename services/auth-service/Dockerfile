FROM node:22-alpine
RUN apk add --no-cache openssl
WORKDIR /packages/shared
COPY packages/shared/package.json packages/shared/tsconfig.json ./
COPY packages/shared/src ./src
RUN npm install && npm run build
WORKDIR /app
COPY services/auth-service/package.json ./
RUN npm install
COPY services/auth-service/tsconfig.json ./
COPY services/auth-service/prisma ./prisma
COPY services/auth-service/src ./src
RUN npx prisma generate && npm run build
EXPOSE 3001
CMD ["sh", "-c", "npx prisma db push && node dist/index.js"]
