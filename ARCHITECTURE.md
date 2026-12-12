# Architecture

Chat-to-Order is a small monorepo with three deployable apps (bot, API, dashboard), one
shared library, and a PostgreSQL database.

## System overview

```mermaid
flowchart LR
    C[Customer<br/>Telegram] -->|messages / buttons| B[Bot<br/>grammY + Gemini]
    B -->|X-Bot-Key<br/>REST| A[API<br/>Fastify + Prisma]
    S[Staff<br/>Browser] --> D[Dashboard<br/>Next.js]
    D -->|session cookie<br/>REST + /api/auth proxy| A
    A --> P[(PostgreSQL)]
    B -.->|extract order| G[Google Gemini]
    SH[[shared<br/>Zod schemas]] -.-> B
    SH -.-> A
```

| Component | Folder | Tech | Talks to |
|---|---|---|---|
| Bot | `bot/` | Node, TypeScript, grammY, `@google/genai` | Telegram, Gemini, API |
| API | `api/` | Fastify 5, Prisma 7, Better Auth, Zod | PostgreSQL |
| Dashboard | `dashboard/` | Next.js 16, React | API |
| Shared | `shared/` | Zod | imported by bot and API |
| Database | n/a | PostgreSQL | API only |

Only the API touches the database. The bot and dashboard are both API clients.

## Bot

Source: `bot/src/`

- **`channels/`**: a `ChannelAdapter` interface (`types.ts`) with a Telegram implementation
  (`telegram.ts`). grammY is imported only here (enforced by
  `bot/tests/no-grammy-outside-channels.sh`), so another channel such as WhatsApp can be added
  without touching the order logic.
- **`extract.ts`**: sends the customer's message to Gemini and validates the JSON reply with the
  shared `ExtractedOrderSchema`. Output: items (raw name, quantity, size, color), address,
  payment method, detected language, and a list of missing fields.
- **`match.ts`**: matches raw product names and sizes/colors to real catalog products and
  variants using aliases.
- **`clarify.ts`**: decides the next question (ambiguous product, size, address, payment) and
  applies the customer's answer to the draft.
- **`confirm.ts`**: builds the order summary and the Confirm / Edit / Cancel buttons.
- **`state.ts`**: in-memory conversation state per chat, expiring after 30 minutes.
- **`api.ts`**: HTTP client for the API (`GET /products`, `POST /customers`, `POST /orders`),
  sending `X-Bot-Key`. `catalog/mock.ts` is a drop-in mock used when `USE_MOCK_API=true`.
- **`index.ts`**: wires it together. The catalog is fetched once at startup and cached.

Conversation state machine:

```mermaid
stateDiagram-v2
    [*] --> clarifying: first message extracted
    clarifying --> clarifying: answer / button
    clarifying --> confirming: nothing missing
    confirming --> editing: Edit
    editing --> clarifying: corrected order re-extracted
    confirming --> [*]: Confirm (order placed) / Cancel
```

Because state lives in memory, a bot restart drops open conversations, and only a single bot
instance may run (Telegram long polling allows one consumer).

## API

Source: `api/src/`

- **`server.ts`**: Fastify app with CORS limited to `DASHBOARD_URL`, cookies, the auth plugin,
  and the route modules. `GET /health` is unauthenticated.
- **`auth.ts` / `plugins/auth-plugin.ts`**: Better Auth with email + password, sign-up disabled.
  Staff accounts are created only by `scripts/create-staff.ts` or `scripts/bootstrap.ts`.
- **`guards.ts`**: two pre-handlers.
  - `requireStaff`: needs a valid staff session cookie.
  - `requireBotOrStaff`: accepts the bot's `X-Bot-Key` header (matching `BOT_API_KEY`) **or** a staff session.
- **`routes/`**:

  | Route | Guard | Purpose |
  |---|---|---|
  | `GET /health` | none | liveness |
  | `GET /products` | bot or staff | catalog with variants, aliases and stock |
  | `POST /customers` | bot or staff | find or create a customer by phone / chat id |
  | `POST /orders` | bot or staff | create an order (see below) |
  | `GET /orders`, `GET /orders/:id` | staff | list and detail |
  | `PATCH /orders/:id/status` | staff | status transition |

- **`db.ts`**: Prisma client using the `pg` driver adapter.

### Creating an order (`POST /orders`)

1. Validate the body with the shared Zod schema and load variants and prices from the database.
2. **Duplicate check**: same customer, same items and same address within 10 minutes returns
   the existing order with `duplicate: true` instead of creating another.
3. In one database transaction: re-check stock for every item, decrement stock, write a
   `StockMovement` row (`order_created`), and create the order with its items.
4. Insufficient stock aborts the transaction and returns `409 insufficient_stock`.

Prices are always read server-side, never trusted from the client.

### Status changes (`PATCH /orders/:id/status`)

Allowed statuses: `pending`, `confirmed`, `shipped`, `delivered`, `cancelled`. Rules:
unchanged status is rejected, a cancelled order cannot be reopened, and cancelling restores
stock and records a `StockMovement` (`order_cancelled`) in the same transaction.

## Data model

Defined in `api/prisma/schema.prisma`.

```mermaid
erDiagram
    Product ||--o{ ProductAlias : has
    Product ||--o{ ProductVariant : has
    Customer ||--o{ Order : places
    Order ||--|{ OrderItem : contains
    ProductVariant ||--o{ OrderItem : "sold as"
    ProductVariant ||--o{ StockMovement : "stock changes"
    User ||--o{ Session : has
    User ||--o{ Account : has
```

- **Product / ProductAlias / ProductVariant**: a product has many aliases (English, Bangla,
  Banglish spellings) used for matching, and variants (size, color, price, stock).
- **Customer**: identified by `phone` (the bot stores the Telegram chat id here).
- **Order / OrderItem**: order totals and per-line `unitPrice` and `lineTotal` are stored at
  order time. `paymentMethod` is `cod`, `bkash` or `nagad`.
- **StockMovement**: an audit trail of every stock change (`order_created`, `order_cancelled`, `manual`).
- **User / Session / Account / Verification**: Better Auth tables for staff login.

## Dashboard

Source: `dashboard/src/app/`

| Route | Purpose |
|---|---|
| `/login` | staff sign-in |
| `/orders` | order list |
| `/orders/[id]` | detail and status change (server action) |
| `/orders/[id]/invoice` | printable invoice |
| `/board` | status board view |
| `/inventory` | stock with low / medium / ok levels |

Auth flow: the browser calls `/api/auth/*` on the dashboard, and `next.config.ts` **rewrites**
those requests to the API, so the session cookie belongs to the dashboard's own domain. Server
components and actions in `lib/api.ts` forward that cookie to the API on each request. Because
`API_URL` is used in the rewrite, it is evaluated at **build time**, and `NEXT_PUBLIC_APP_URL`
is baked into the client bundle, so changing either needs a rebuild.

## Shared package

`shared/src/order.ts` holds the Zod schemas for payment method, order status, the LLM's
extracted order, and create-order payloads. The bot validates LLM output with them and the API
validates incoming requests with them, so both sides agree on one contract.

## Authentication summary

| Caller | Credential | Can use |
|---|---|---|
| Bot | `X-Bot-Key` header = `BOT_API_KEY` | `/products`, `/customers`, `POST /orders` |
| Staff (dashboard) | Better Auth session cookie | everything |
| Anyone else | none | `/health` only |

## Deployment

```mermaid
flowchart LR
    GH[GitHub repo] -->|push to main| R[Railway]
    R --> DB[(Postgres)]
    R --> API[api service<br/>public domain]
    R --> DASH[dashboard service<br/>public domain]
    R --> BOT[bot worker<br/>no domain]
    DASH --> API
    BOT --> API
    API --> DB
```

- The API start command runs `prisma migrate deploy`, then `scripts/bootstrap.ts`
  (first staff user, seed only if no products), then the server.
- The root directory of each service must be the repository root so the `shared` workspace is
  installed. Node 22 is pinned through `engines`.
- The bot holds a long-polling connection to Telegram and needs no inbound port, so it runs
  as a worker (or a service with no public domain).

## Known limitations and ideas

- Conversation state is in memory: restarts lose open chats, and the bot cannot be scaled past
  one instance without moving state to Redis or the database.
- The product catalog is cached once at bot startup, so catalog and stock edits need a bot
  restart to appear in matching.
- `bot/src/llm.ts` (an OpenAI client) is not used; extraction runs on Gemini.
- `prisma db seed` is destructive and meant for development only.
- No automated test suite yet beyond the adapter-boundary check and `bot/tests/accuracy.ts`.