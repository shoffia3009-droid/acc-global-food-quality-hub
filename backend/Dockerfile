FROM node:24-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev --no-audit --no-fund
COPY scripts ./scripts
RUN npm run build
COPY ui-mode.mjs ./
COPY preview-ui.generated.mjs ./
COPY data-api.mjs data-policy.mjs data-codec.mjs files-api.mjs ./
COPY server.mjs local.mjs runtime-identity.mjs ./
USER node
EXPOSE 8080
CMD ["node", "local.mjs"]
