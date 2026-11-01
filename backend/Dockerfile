FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev --no-audit --no-fund
COPY server.mjs local.mjs ./
USER node
EXPOSE 8080
CMD ["node", "local.mjs"]
