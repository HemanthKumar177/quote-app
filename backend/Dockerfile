# Stage 1: install the production dependencies from the lock file.
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# Stage 2: the image that runs. Only the production dependencies and the source code are copied in.
FROM node:22-alpine
ENV NODE_ENV=production \
    PORT=3000 \
    HOST=0.0.0.0
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY src ./src
# The node user already exists in the official image.
USER node
EXPOSE 3000
CMD ["node", "src/server.js"]
