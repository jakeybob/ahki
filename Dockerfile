# Build on the build machine's own platform: the output is plain JS, so it suits any CPU.
FROM --platform=$BUILDPLATFORM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# The server has no dependencies, so this needs no node_modules.
# Keep it free of RUN steps: they would need emulation for the ARM image.
FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY server ./server
COPY --from=build /app/dist ./dist
USER node
EXPOSE 8787
CMD ["node", "server/index.mjs"]
