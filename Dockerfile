# Kokoro com o banco do próprio código, para hospedar na internet.
# Passo a passo em docs/HOSPEDAGEM.md.
FROM node:22-bookworm-slim AS montagem
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN KOKORO_ONLINE=1 node scripts/local.mjs --so-build

# Só o que o servidor usa: nada do que serve para montar o app.
FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production KOKORO_ONLINE=1 KOKORO_DATA=/dados
COPY --from=montagem /app/node_modules/@electric-sql/pglite node_modules/@electric-sql/pglite
COPY --from=montagem /app/node_modules/ws node_modules/ws
COPY --from=montagem /app/dist-online dist-online
COPY package.json vercel.json ./
COPY scripts scripts
COPY supabase supabase
EXPOSE 4190
CMD ["node", "scripts/local.mjs", "--sem-build"]
