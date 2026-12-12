# Chat-to-Order

Customers place orders by chatting with a Telegram bot in English, Bangla or Banglish
("ekta lal shirt M size, Mirpur e pathan, bkash"). An LLM turns the message into a
structured order, the bot asks for anything missing, and the confirmed order lands in a
staff dashboard where it can be tracked, fulfilled and invoiced.


## Features

- **Telegram ordering bot** that understands English, Bangla and Banglish
- **LLM extraction** (Google Gemini) of items, size, color, address and payment method
- **Guided clarification**: asks only for what is missing, with buttons for sizes, product
  choices and payment
- **Confirm / edit / cancel** summary before an order is placed
- **Live stock handling**: stock is checked and decremented inside a database transaction,
  and restored when an order is cancelled
- **Duplicate-order protection** (same customer, items and address within 10 minutes)
- **Staff dashboard** (Next.js): order list, order detail, status updates, board view,
  inventory with low-stock levels, printable invoice
- **Staff-only login** (Better Auth, sign-up disabled)

## Repository layout

| Folder | What it is |
|---|---|
| `bot/` | Telegram bot (grammY) + Gemini extraction + conversation flow |
| `api/` | Fastify REST API, Prisma + PostgreSQL, auth |
| `dashboard/` | Next.js 16 staff dashboard |
| `shared/` | Zod schemas shared by bot and API |
| `docs/openapi.yaml` | API contract |
| `products.json` | Product catalog data |

It is an npm workspaces monorepo: run `npm install` once at the root.

## Run locally

Requirements: Node 22, Docker (for Postgres), a Telegram bot token from
[@BotFather](https://t.me/BotFather), and a Google Gemini API key.

```bash
# 1. install everything
npm install

# 2. start Postgres (host port 5433)
docker compose up -d db

# 3. configure environment
cp .env.example .env
#   DATABASE_URL must match the compose port, e.g.
#   postgresql://app:app@localhost:5433/chatorder
#   fill in TELEGRAM_BOT_TOKEN, LLM_API_KEY, and random BETTER_AUTH_SECRET / BOT_API_KEY

# 4. set up the database
cd api
npx prisma generate --config prisma7.config.ts
npx prisma migrate deploy --config prisma7.config.ts
npx tsx scripts/create-staff.ts staff@example.com "changeme123" "Staff One"
npx prisma db seed --config prisma7.config.ts
cd ..

# 5. run the three apps (separate terminals)
cd api       && npm run dev      # http://localhost:3001
cd dashboard && npm run dev      # http://localhost:3000
cd bot       && npm start        # starts the Telegram bot
```

Log in at http://localhost:3000 with the staff account you created.
The bot needs `API_BASE_URL` (or `API_URL`) and `API_KEY` (or `BOT_API_KEY`) pointing at the
API; set `USE_MOCK_API=true` to run the bot against a built-in mock catalog instead.

> Resetting the database with `docker compose down -v` wipes it. Re-run step 4 afterwards.
> `prisma db seed` **deletes existing products and orders** before inserting sample data, so
> never run it on a database you care about.

## Environment variables

| Variable | Used by | Purpose |
|---|---|---|
| `DATABASE_URL` | api | PostgreSQL connection string |
| `BETTER_AUTH_SECRET` | api, dashboard | Session signing secret (same value on both) |
| `BETTER_AUTH_URL` | api, dashboard | Public URL of the dashboard |
| `DASHBOARD_URL` | api | Dashboard origin, used for CORS and trusted origins |
| `BOT_API_KEY` | api | Shared secret the bot sends as `X-Bot-Key` |
| `PORT` | api | HTTP port (default 3001; hosts like Railway set it) |
| `STAFF_EMAIL`, `STAFF_PASSWORD`, `STAFF_NAME` | api | First staff login, created on first start if no user exists |
| `API_URL` | dashboard | Public URL of the API (read at build time) |
| `NEXT_PUBLIC_APP_URL` | dashboard | Public URL of the dashboard (baked in at build time) |
| `TELEGRAM_BOT_TOKEN` | bot | Token from @BotFather |
| `LLM_API_KEY` | bot | Google Gemini API key |
| `API_BASE_URL` / `API_URL` | bot | Public URL of the API, including `https://` |
| `API_KEY` / `BOT_API_KEY` | bot | Must equal the API's `BOT_API_KEY` |
| `USE_MOCK_API` | bot | `true` to use the mock catalog |

## Deploy

The app has three runtime services (api, dashboard, bot) plus PostgreSQL. Two ready paths:

- **Railway**: create one project with a Postgres database and three services from this
  repo. Leave **Root Directory empty** (the workspaces need the whole repo), and use:

  | Service | Build command | Start command |
  |---|---|---|
  | api | `npm ci --include=dev && cd api && npx prisma generate --config prisma7.config.ts` | `cd api && npx prisma migrate deploy --config prisma7.config.ts && npx tsx scripts/bootstrap.ts && npx tsx src/server.ts` |
  | dashboard | `npm ci --include=dev && npm run build --workspace dashboard` | `npm run start --workspace dashboard` |
  | bot | `npm ci --include=dev` | `cd bot && npx tsx src/index.ts` |

  Give the api and dashboard a public domain; the bot needs none. Use Node 22
  (`engines` in the root `package.json`). After the first deploy, set the URL variables above
  to the real domains and redeploy the dashboard.
- **Render**: `render.yaml` is a Blueprint for the same setup (note Render may require a
  payment method).

Run **only one** bot instance, because Telegram long polling conflicts if two run.

`api/scripts/bootstrap.ts` runs on every API start: it creates the first staff user if none
exists and seeds sample products only when the product table is empty.

## Order flow in one minute

1. Customer messages the bot.
2. Gemini extracts items, size/color, address and payment method.
3. The bot matches product names against the catalog and asks follow-ups for anything missing.
4. The bot shows a summary with **Confirm / Edit / Cancel** buttons.
5. On confirm, the API validates stock, decrements it, and creates a `pending` order.
6. Staff move it through `pending → confirmed → shipped → delivered` (or `cancelled`).

## API

Endpoints are documented in [`docs/openapi.yaml`](docs/openapi.yaml). In short:
`GET /health`, `GET /products`, `POST /customers`, `POST /orders` (bot or staff),
`GET /orders`, `GET /orders/:id`, `PATCH /orders/:id/status` (staff only).

## Scripts

```bash
npm run lint          # ESLint
npm run format        # Prettier
npm run test:adapter  # checks grammY is only imported inside bot/src/channels
```

Login: staff@example.com / changeme123