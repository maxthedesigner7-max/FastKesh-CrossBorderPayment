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
├── backend/                    ← Spring Boot 3 + Java 21
│   ├── src/main/java/com/fastkesh/
│   │   ├── config/             ← Security, filters
│   │   ├── controller/
│   │   │   ├── publicapi/      ← POST /api/v1/payments
│   │   │   ├── agent/          ← Agent confirmation endpoint
│   │   │   └── internal/       ← Reconciliation API
│   │   ├── entity/             ← JPA entities (no balance columns!)
│   │   ├── repository/         ← Spring Data repos
│   │   └── service/
│   │       ├── LedgerService          ← The brain (atomic swap)
│   │       ├── BalanceCacheService    ← Redis float cache
│   │       ├── TransactionOrchestrator ← State machine
│   │       ├── AgentMatchingService   ← Cache-first liquidity check
│   │       ├── BankReconciliationService ← Auto float top-up
│   │       ├── FxRateService          ← Dynamic pricing
│   │       └── MerchantService        ← Webhooks + API keys
│   └── src/main/resources/
│       ├── db/migration/V1__initial_schema.sql
│       └── application.yml
├── docker-compose.yml
└── README.md
```

## Quick Start

### 1. Start infrastructure

```bash
docker-compose up postgres redis -d
```

### 2. Run the backend

```bash
cd backend
./mvnw spring-boot:run
```

### 3. Swagger API Docs

```
http://localhost:8080/swagger-ui.html
```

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
  -H "Content-Type: application/json" \
  -d '[{"reference":"ASE-BD-0001","amount":500.00,"currency":"USD","bankTxnId":"BNK123"}]'
```

| BDT | Bangladesh | bKash, Nagad, Rocket |

## Key Design Principles

- **No balance columns**: All balances are derived from immutable ledger entries
- **Atomic swaps**: 5 ledger entries in one `@Transactional` block — zero money lost
- **Cache-first**: Redis float reads happen in <1ms before every transaction
- **BigDecimal everywhere**: No floating-point on currency, ever
- **Idempotent**: Duplicate `externalId` returns the existing transaction
