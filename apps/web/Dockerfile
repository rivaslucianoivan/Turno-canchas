FROM node:24-slim AS deps
WORKDIR /srv
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
# Sin scripts de instalación: una dependencia no puede ejecutar código al instalarse
RUN npm ci --ignore-scripts

# Imagen con las herramientas de prueba
FROM deps AS test
COPY . .
CMD ["sh", "-c", "npm run format:check && npm run lint && npm run typecheck && npm test"]

FROM deps AS build
COPY . .
RUN npm run build

# Imagen final: solo lo que Next.js necesita para ejecutar
FROM node:24-slim AS runtime
WORKDIR /srv
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build --chown=node:node /srv/.next/standalone ./
COPY --from=build --chown=node:node /srv/.next/static ./.next/static
# El servicio no corre como administrador (root)
USER node
EXPOSE 3000
CMD ["node", "server.js"]
