# SPDX-FileCopyrightText: 2026-2027 ASPTechnologies Incorporation
# SPDX-License-Identifier: MIT

# The full application: the API and the web interface, without PostgreSQL. compose.yaml adds that.
# The build stages run on the processor of the computer that builds the image. Only JavaScript is copied from them, so the
# same files work in the image for every platform.

FROM --platform=${BUILDPLATFORM:-linux/amd64} node:26-alpine AS manifests
WORKDIR /app
COPY package.json package-lock.json ./
COPY shared/package.json shared/
COPY backend/package.json backend/
COPY frontend/package.json frontend/

FROM manifests AS frontend
RUN npm ci --ignore-scripts --no-audit --no-fund
COPY LICENSE CHANGELOG.md PRIVACY_POLICY.md ./
COPY shared/src shared/src
COPY frontend frontend
# 1 leaves out the setting for automatic updates
ARG RESUVUE_NO_UPDATER=
RUN RESUVUE_NO_UPDATER="$RESUVUE_NO_UPDATER" npm run build

FROM manifests AS dependencies
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund --workspace backend --workspace shared

FROM node:26-alpine
LABEL org.opencontainers.image.title="ResuVue" \
      org.opencontainers.image.description="Create professional résumés. Free and open source." \
      org.opencontainers.image.source="https://github.com/ASPTechInc/ResuVue" \
      org.opencontainers.image.url="https://asptechinc.github.io/ResuVue/" \
      org.opencontainers.image.licenses="MIT"
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000
COPY LICENSE package.json ./
COPY --from=dependencies /app/node_modules node_modules
COPY shared/package.json shared/
COPY shared/src shared/src
COPY backend/package.json backend/
COPY backend/src backend/src
COPY --from=frontend /app/frontend/dist frontend/dist
USER node
EXPOSE 3000
HEALTHCHECK --interval=10s --timeout=5s --start-period=30s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:3000/api/health || exit 1
CMD ["node", "backend/src/server.js"]
