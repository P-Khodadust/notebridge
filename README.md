<div align="center">

<img src="docs/banner.svg" alt="NoteBridge: your notes, in the AI apps you choose" width="100%">

### A remote MCP server with real OAuth account linking, and the web app that goes with it

[![CI](https://github.com/P-Khodadust/notebridge/actions/workflows/ci.yml/badge.svg)](https://github.com/P-Khodadust/notebridge/actions/workflows/ci.yml)
![MCP 2026-07-28](https://img.shields.io/badge/MCP-2026--07--28-2450b8?style=flat-square)
![OAuth 2.1](https://img.shields.io/badge/OAuth-2.1-0f5c4d?style=flat-square)
![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178c6?style=flat-square)
[![MIT](https://img.shields.io/badge/license-MIT-lightgrey?style=flat-square)](LICENSE)

**[Live demo](https://notebridge-mcp.vercel.app)** · **[Video, 71 seconds](docs/demo.mp4)** · [What it does](#-what-it-does) · [How it works](#-how-it-works) · [Connect an app](#-connect-an-app) · [Run it locally](#-run-it-locally) · [Deploy](#-deploy)

</div>

---

NoteBridge keeps notes and tasks, and lets Claude, ChatGPT or any other MCP client work with them once you say yes. You sign in, choose what the app may do, and can cut it off at any moment.

![The consent screen: what Claude can see, can change and can't do](docs/screenshots/consent.png)

## ✨ What it does

| | |
|---|---|
| **Account linking** | An app sends you to NoteBridge to sign in and approve four separate permissions. No API keys to copy. |
| **Seven tools** | Search, read, create and edit notes. List, create and complete tasks. |
| **A resource and a prompt** | Notes are readable as `notes://{id}`, and `weekly_review` walks you through your week. |
| **Connected apps** | See what each app can do and when it last did it. Revoking works on its very next call. |
| **Activity log** | Every read and change by an app is recorded, including the ones that failed. |
| **Safe editing** | Notes save as you type. If an app changed the note in the meantime, your older copy can't overwrite it. |

| Notes | Connected apps |
|---|---|
| ![Notes with the editor open](docs/screenshots/notes.png) | ![Connected apps with their permissions](docs/screenshots/connected-apps.png) |
| **Tasks** | **Activity, in dark mode** |
| ![Tasks grouped by due date](docs/screenshots/tasks.png) | ![Activity log](docs/screenshots/activity.png) |

## 🔧 How it works

```mermaid
flowchart LR
  subgraph clients [AI apps]
    claude[Claude]
    chatgpt[ChatGPT]
    other[Any MCP client]
  end
  subgraph app [NoteBridge on Next.js]
    mcp["/mcp<br>tools, resource, prompt"]
    oauth["OAuth 2.1 server<br>(Better Auth)"]
    web["Web app<br>dashboard, consent"]
    services["Services<br>notes, tasks, audit log"]
  end
  user((You)) --> web
  clients -- "1. discover, sign in, get a token" --> oauth
  oauth -- "2. ask for consent" --> web
  clients -- "3. call tools with the token" --> mcp
  mcp --> services
  web --> services
  services --> db[(Postgres)]
  oauth --> db
```

The web app and the MCP tools call the same service functions, and each of those takes the user's id, so there is one place where ownership is enforced.

**Connecting an app**

1. The app calls `/mcp` without a token and gets a `401` that points to the [protected resource metadata](https://datatracker.ietf.org/doc/html/rfc9728).
2. It identifies itself with a [client ID metadata document](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization), or registers itself (DCR) if it doesn't support those yet.
3. You sign in and approve. PKCE (S256) is required, and the token only works for this server's `/mcp` address.
4. Access tokens last 15 minutes. Refresh tokens last 30 days and are replaced each time they are used.

An app picks its own name, so a name proves nothing. NoteBridge shows a logo only when the app's address belongs to that brand (MCP Inspector, which runs on your computer, is recognized by its port), and the consent screen names every website the app can send your access to.

**On every call**, the server checks the token, checks that you still allow the app, checks the permission that tool needs, applies a limit of 60 calls per minute per user, and writes to the activity log. Because of the second check, revoking an app doesn't have to wait for its token to expire.

| Tool | Permission | What it does |
|---|---|---|
| `search_notes` | `notes:read` | Finds notes by words and tag |
| `get_note` | `notes:read` | Reads one note in full |
| `create_note` | `notes:write` | Saves a new note |
| `update_note` | `notes:write` | Changes the title, body or tags |
| `list_tasks` | `tasks:read` | Lists tasks by status and due date |
| `create_task` | `tasks:write` | Adds a task |
| `complete_task` | `tasks:write` | Marks a task as done |

There is no delete tool on purpose: only you can delete things, in the web app. Error messages are written for a model to act on, for example `There is no note with id "…". Use search_notes to find it.`

### Stack

Next.js 16 and React 19, TypeScript, the official MCP TypeScript SDK 2, Better Auth 1.7 (sign-in and the OAuth server), Prisma 7, Postgres, zod, Tailwind CSS 4, shadcn/ui, Vitest. Icons are from Lucide, and the fonts are Instrument Sans and Source Serif 4.

## 🔌 Connect an app

The live demo's address is `https://notebridge-mcp.vercel.app/mcp`. For your own deployment, use its address ending in `/mcp`. Claude and ChatGPT connect from their own servers, so they can't reach `localhost`.

Tested with Claude and MCP Inspector. ChatGPT uses the same standards but hasn't been tested yet. The screenshots show sample data.

**Claude** (web and desktop) · [official steps](https://claude.com/docs/connectors/custom/add-unlisted)

1. Open [Connectors](https://claude.ai/customize/connectors), then **Add** and **Add custom connector**.
2. Enter the server address, and keep the sign-in options that Claude marks **Detected**.
3. Click **Add**, then **Connect**, and approve access in NoteBridge.

The Free plan allows one custom connector. On Team and Enterprise plans, an owner adds it first.

**ChatGPT** (web) · [official steps](https://developers.openai.com/api/docs/guides/custom-mcp-server)

1. Open [Plugins](https://chatgpt.com/plugins), select the plus button, then **Add custom MCP server**.
2. Enter a name and the server address, and choose OAuth.
3. Accept the risk warning, select **Create as a plugin**, and approve access in NoteBridge.
4. Install the plugin, start a new chat, type `@` and pick it.

**Claude Code** also works against `localhost`:

```bash
claude mcp add --transport http notebridge http://localhost:3000/mcp
```

Then run `/mcp` inside Claude Code and choose NoteBridge to sign in.

**MCP Inspector**, for testing:

```bash
npx @modelcontextprotocol/inspector --transport http --server-url http://localhost:3000/mcp
```

Turn on the switch next to the server. It opens the same sign-in and consent screens, then lists the tools, the prompt and your notes. The Inspector keeps its tokens in your system keychain; set `MCP_INSPECTOR_SECRET_STORE=memory` to keep them only while it runs.

## 📦 Run it locally

You need Node 24, pnpm, and Docker or Podman.

```bash
cp .env.example .env      # set BETTER_AUTH_SECRET: openssl rand -base64 32
docker compose up -d      # Postgres on port 5433
pnpm install
pnpm db:generate
pnpm db:deploy
pnpm dev
```

Open <http://localhost:3000> and enter any email address. Without a Resend key, the sign-in link is printed in the terminal.

| Variable | Needed | What it is |
|---|---|---|
| `DATABASE_URL` | Always | Postgres connection string |
| `APP_URL` | Always | Public address of the app, without a path. Tokens are tied to it. |
| `BETTER_AUTH_SECRET` | Always | At least 32 characters. Signs sessions and encrypts keys. |
| `RESEND_API_KEY`, `EMAIL_FROM` | Optional | Sends sign-in links. Without them, email sign-in is off in production. |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | Optional | Adds "Continue with GitHub". Production needs this or Resend. Callback: `<APP_URL>/api/auth/callback/github` |

## 🧪 Tests

```bash
pnpm lint && pnpm typecheck && pnpm test
```

The tests run against a real Postgres database, which they create themselves. They cover every tool, the resource and the prompt. The integration tests act as a real MCP client: register, sign in, approve, call tools, refresh the token and get revoked. [CI](.github/workflows/ci.yml) runs the same checks and a production build.

## 🚀 Deploy

The free plans of Vercel, Neon and Resend are enough for a demo.

1. Import the repository in [Vercel](https://vercel.com/new) and add the **Neon** integration. It sets `DATABASE_URL` and `DATABASE_URL_UNPOOLED`.
2. Set `APP_URL` to the production address and `BETTER_AUTH_SECRET` to a new secret.
3. Create a [GitHub OAuth app](https://github.com/settings/developers) with the callback address from the table above, and set both GitHub variables.
4. For email sign-in, verify a domain in [Resend](https://resend.com/domains), then set `RESEND_API_KEY` and `EMAIL_FROM`. Leave them out to offer GitHub only.
5. Deploy. [`vercel.json`](vercel.json) applies database migrations over the direct connection before each build.

Choose the same region for the Vercel functions and the Neon database, because every tool call makes several queries.

## 🎬 Demo video script

The [recorded demo](docs/demo.mp4) shows this flow with Claude Code and captions. This script is for a narrated version with Claude on the web.

About 75 seconds. Have NoteBridge open in one tab and Claude in another.

| Time | On screen | Say |
|---|---|---|
| 0:00 | Tasks page, a few tasks due this week | "This is NoteBridge. My notes and tasks live here, and I want Claude to work with them, without handing over a password or an API key." |
| 0:08 | Claude: Connectors, **Add custom connector**, paste the address | "I add it to Claude like any other connector, with one address." |
| 0:18 | The consent screen. Pause on it. | "Claude sends me here. I can see what it may read, what it may change, and that it can never delete anything." |
| 0:28 | Press **Allow access**, the line joins, back to Claude | "I allow it, and the account is linked." |
| 0:34 | Ask Claude: "What's due this week?" | "Now I just ask." |
| 0:44 | Claude lists the tasks | "Those are my real tasks, read through the MCP server." |
| 0:48 | Ask: "Add a task to call the landlord on Friday" | "It can also write, because I allowed that." |
| 0:56 | Switch to NoteBridge. The task is there. | "And it's already in the app." |
| 1:02 | Activity page | "Everything an app does is logged." |
| 1:07 | Connected apps, **Revoke access**. Ask Claude again, and it's refused. | "When I'm done, I revoke it, and access ends right away." |

## 🧭 What I'd do next

- **Full-text search.** Search scans a user's notes today, which is fine for thousands of notes and slow beyond that.
- **An exact rate limit.** Calls that arrive at the same instant can slip slightly past the limit.
- **Permission changes without reconnecting**, such as turning off writing for one app.
- **Version history for notes**, so an app's edit can be undone.
- **Error tracking and uptime checks** on the deployed server.

## 📄 License

[MIT](LICENSE)

The logos of Claude, ChatGPT, Cursor and other products belong to their owners. They are only used to identify those apps, and don't mean that the owners endorse this project. Most of the files come from [Lobe Icons](https://github.com/lobehub/lobe-icons) (MIT), and the VS Code icon is Microsoft's own.
