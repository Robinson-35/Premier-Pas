FROM node:22-slim

ENV NODE_ENV=production
WORKDIR /app

# Dépendances d'abord : cette couche n'est reconstruite que si les package.json changent.
COPY package*.json ./
COPY api/package.json api/
RUN if [ -f package-lock.json ]; then npm ci -w api --omit=dev; else npm install -w api --omit=dev; fi \
  && npm cache clean --force

COPY api/ api/

WORKDIR /app/api
USER node
EXPOSE 3000
CMD ["node", "src/server.js"]
