# FastKesh | Global Payment Infrastructure

> Cross-border payment infrastructure that lets overseas merchants receive funds in seconds while local customers pay agents using bKash, Nagad, or Rocket.

## How It Works

```
[Customer] → pays bKash/Nagad/Rocket locally → [Agent]
[Agent Float] → debited atomically via Ledger → [Merchant USD Credit]
[Merchant] ← receives Webhook ← [Platform]
```

## Project Structure

```
FastKesh-CrossBorderPayment/
├── backend/                    ← Spring Boot 3.3 + Java 21 (Maven)
│   ├── src/main/java/com/fastkesh/
│   │   ├── config/             ← Security, JWT & API-key filters
│   │   ├── controller/         ← publicapi/ (/api/v1), admin/, agent/,
│   │   │                         merchant/, internal/
│   │   ├── dto/                ← request records + dto/response typed bodies
│   │   ├── entity/             ← JPA entities (no balance columns!)
│   │   ├── repository/         ← Spring Data repos
│   │   ├── service/            ← LedgerService (atomic swap), TransactionOrchestrator
│   │   │                         (state machine), AgentMatchingService, FxRateService,
│   │   │                         MerchantService (webhooks + API keys), AnalyticsService …
│   │   └── exception/          ← GlobalExceptionHandler → ErrorResponse
│   └── src/main/resources/
│       ├── db/migration/       ← Flyway V1 … V25
│       └── application.yml
├── admin-portal/  merchant-portal/  agent-portal/   ← React 19 + Ant Design (Vite)
├── fastkesh-public/                                 ← marketing site (React + TS)
├── shared/                                          ← @fastkesh/shared (theme, api,
│                                                      auth, components, utils)
├── docker-compose.yml
└── README.md
```

## Quick Start

### 1. Start infrastructure

```bash
docker compose up postgres redis -d
```

### 2. Run the backend

Needs JDK 21 and a `.env` (copy `.env.docker.example`, fill in `DB_USERNAME`,
`DB_PASSWORD`, `JWT_SECRET`, `SMS_GATEWAY_SECRET`). Then:

```bash
bash start-backend.sh
```

This runs `mvn spring-boot:run` with the `seed` profile, which creates the three
portal login accounts on first boot (`admin@` / `merchant@` / `agent@fastkesh.com`).
The whole stack (backend + db + redis) can also be brought up with
`docker compose up --build -d`.

### 3. Swagger API Docs

`http://localhost:8080/swagger-ui/index.html` — requires an admin JWT
(`ROLE_ADMIN` / `ROLE_SUPER_ADMIN`).

## Core APIs

### Create a Payment (Merchant)
```bash
curl -X POST http://localhost:8080/api/v1/payments \
  -H "Authorization: Bearer sk_live_YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"externalId":"order_001","amount":100.00,"targetCurrency":"BDT"}'
```

### Ingest Bank Statement (Internal)
```bash
curl -X POST http://localhost:8080/api/internal/reconcile/bank-statement \
  -H "Authorization: Bearer <SUPER_ADMIN JWT>" \
  -H "Content-Type: application/json" \
  -d '[{"reference":"ASE-BD-0001","amount":500.00,"currency":"USD","bankTxnId":"BNK123"}]'
```

## Corridors

| Local currency | Country    | Methods              |
|----------------|------------|----------------------|
| BDT            | Bangladesh | bKash, Nagad, Rocket |

## Key Design Principles

- **No balance columns**: All balances are derived from immutable ledger entries
- **Atomic swaps**: 5 ledger entries in one `@Transactional` block — zero money lost
- **Cache-first**: Redis float reads happen in <1ms before every transaction
- **BigDecimal everywhere**: No floating-point on currency, ever
- **Idempotent**: Duplicate `externalId` returns the existing transaction
