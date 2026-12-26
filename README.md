# NoteBridge

A remote MCP server that lets Claude, ChatGPT and other MCP clients read and write a user's notes and tasks, with OAuth account linking and a small web app.

> Work in progress.

## Local setup

Needs Node 24, pnpm and Docker (or Podman).

```bash
cp .env.example .env   # then set BETTER_AUTH_SECRET
docker compose up -d
pnpm install
pnpm db:generate
pnpm dev
```

## Checks

```bash
pnpm lint
pnpm typecheck
pnpm test
```
