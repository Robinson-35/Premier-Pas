# Étape 1 : construction de l'interface React avec Vite.
FROM node:22-slim AS construction
WORKDIR /app
COPY package*.json ./
COPY api/package.json api/
COPY web/package.json web/
RUN if [ -f package-lock.json ]; then npm ci -w web; else npm install -w web; fi
COPY web/ web/
RUN npm run build -w web

# Étape 2 : Caddy sert les fichiers construits, en HTTPS.
FROM caddy:2
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=construction /app/web/dist /srv
