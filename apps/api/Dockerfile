FROM node:24-slim AS deps
WORKDIR /srv
COPY package.json package-lock.json ./
# Sin scripts de instalación: una dependencia no puede ejecutar código al instalarse
RUN npm ci --ignore-scripts

# Imagen con las herramientas de prueba
FROM deps AS test
COPY . .
CMD ["sh", "-c", "npm run format:check && npm run lint && npm run typecheck && npm test && npm run test:e2e"]

FROM deps AS build
COPY . .
RUN npm run build && npm prune --omit=dev

# Imagen final: código compilado y dependencias de producción
FROM node:24-slim AS runtime
WORKDIR /srv
ENV NODE_ENV=production
COPY --from=build /srv/package.json ./
COPY --from=build /srv/node_modules ./node_modules
COPY --from=build /srv/dist ./dist
# El servicio no corre como administrador (root)
USER node
EXPOSE 3000
CMD ["node", "dist/main.js"]
