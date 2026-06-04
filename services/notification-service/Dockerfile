FROM node:22-alpine
RUN apk add --no-cache openssl
WORKDIR /packages/shared
COPY packages/shared/package.json packages/shared/tsconfig.json ./
COPY packages/shared/src ./src
RUN npm install && npm run build
WORKDIR /app
COPY services/notification-service/package.json ./
RUN npm install
COPY services/notification-service/tsconfig.json ./
COPY services/notification-service/prisma ./prisma
COPY services/notification-service/src ./src
COPY branding ./assets/branding
RUN npx prisma generate && npm run build
EXPOSE 3008
CMD ["sh", "-c", "npx prisma db push && node dist/index.js"]
