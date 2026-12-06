# Gen AI handoff (draft)

This is a proposed integration boundary based on the PRD; it is not an implemented service contract
until the Gen AI and backend owners review it. The Gen AI service and its model are not currently
present in this repository.

## Responsibility boundary

1. The frontend calls the authenticated backend only.
2. The backend checks the user role and obtains any operational data from authorized backend APIs.
3. The backend may send a minimal, non-sensitive question to the Gen AI service for intent
   classification.
4. The backend validates the intent and parameters, fetches the authorized data, then sends only
   that result payload to a language model for wording.
5. The model must not query PostgreSQL, receive database credentials or user access tokens, or invent
   operational numbers.

Do not send customer identities, prescriptions, or other identifying health information. Unsupported
requests, including diagnosis, treatment, or dosage requests, must be declined.

## Proposed FastAPI endpoints

The path and schema below are a starting point for review. The Gen AI owner should confirm the
intent taxonomy, confidence threshold, model/provider, and error details before implementation.

### `POST /v1/intents/classify`

Request:

```json
{
  "question": "Berapa omzet penjualan pada periode ini?",
  "locale": "id-ID"
}
```

Proposed response:

```json
{
  "intent": "sales_summary",
  "confidence": 0.92,
  "parameters": {
    "from": "2026-12-01",
    "to": "2026-12-04"
  }
}
```

Candidate intents: `sales_summary`, `stock_lookup`, `expiry_lookup`, and `unsupported`. This list is
not final. Dates use ISO `YYYY-MM-DD`; the backend must validate them and enforce role permissions
before retrieving data.

### `POST /v1/answers/compose`

Request:

```json
{
  "question": "Berapa omzet penjualan pada periode ini?",
  "locale": "id-ID",
  "context": {
    "intent": "sales_summary",
    "period": {
      "from": "2026-12-01",
      "to": "2026-12-04"
    },
    "metrics": {
      "revenue_idr": 125000,
      "cogs_idr": 80000,
      "gross_profit_idr": 45000
    }
  }
}
```

Proposed response:

```json
{
  "answer": "Omzet pada periode tersebut adalah Rp125.000.",
  "source_keys": ["metrics.revenue_idr"]
}
```

The backend owns the meaning and authorization of each context field. The model may explain supplied
values but must not calculate or introduce a different stock, revenue, cost, profit, or expiry value.
If context is empty or insufficient, return an explicit non-numeric response.

The current backend also exposes an Owner-only sales summary at
`GET /api/v1/sales/summary?from=YYYY-MM-DD&to=YYYY-MM-DD`. It returns completed-sale metrics and a
`dataSource` label (`synthetic`, `operational`, `mixed`, or `empty`). This is an application endpoint,
not permission for the AI service to access PostgreSQL or reuse a user's access token. Agree on the
service-to-service boundary and payload before wiring it into the assistant.

## Reliability and evaluation

- Use request validation and typed Pydantic response models.
- Return explicit 4xx responses for invalid/unsupported requests and 5xx for service failures; do
  not return success-shaped fallback data.
- Configure bounded timeouts and limited retries in the backend client. Surface service failures to
  the caller without fabricating an answer.
- Define and document the low-confidence threshold with the classifier evaluation; do not treat the
  example confidence as a selected threshold.
- Compare at least two model configurations using the same test split and metrics, and document
  measured results and limitations.
- Keep provider credentials in server-side environment configuration only.

## Next owners' decisions

- Confirm intent names, parameters, and date defaults.
- Confirm role access for sales, stock, and expiry intents.
- Agree on timeout, confidence threshold, and service error schema.
- Replace these examples with tested OpenAPI/Pydantic schemas before frontend integration.
