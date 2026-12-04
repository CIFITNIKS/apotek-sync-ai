# Data Science handoff (draft)

This handoff is a starter contract for parallel development. The included dataset is synthetic and
must not be presented as actual Apotek Gen Z behavior or used to claim model performance on real
operations.

## Start without the operational database

Generate the reproducible daily dataset from the repository root:

```powershell
npm run data:synthetic:generate
```

The command writes `data/synthetic/sales-daily.csv`. It contains 180 days ending on 2026-12-04,
eight synthetic products, and one daily aggregate row per product and date. Re-running the command
recreates the same fixture.

| Column                                   | Meaning                                                                                  |
| ---------------------------------------- | ---------------------------------------------------------------------------------------- |
| `date`                                   | Synthetic business date in `YYYY-MM-DD`                                                  |
| `product_id`, `product_name`, `category` | Synthetic product identifiers and labels                                                 |
| `quantity_sold`                          | Aggregated synthetic units sold on that date; zero is an observed zero, not missing data |
| `transaction_count`                      | Synthetic count associated with the daily product aggregate                              |
| `unit_selling_price_idr`                 | Synthetic selling-price snapshot per unit                                                |
| `unit_cost_idr`                          | Synthetic cost snapshot per unit                                                         |
| `revenue_idr`                            | `quantity_sold * unit_selling_price_idr`                                                 |
| `cogs_idr`                               | `quantity_sold * unit_cost_idr`                                                          |
| `is_synthetic`                           | Always `true` for this fixture                                                           |

The fixture intentionally contains simple weekday effects, a smooth trend, deterministic variation,
and a synthetic price change. Those patterns are generator assumptions, not findings about the
pharmacy. The file is a daily aggregate, not a transaction-level export; do not use it to validate
transaction-level behavior or claim representative model accuracy.

## Target integration

- Read operational data read-only. Do not write analysis output into operational tables.
- Keep analysis output in a separate analytics schema or service contract after the team agrees on
  its ownership and permissions.
- Reconcile all aggregates against the operational source before exposing them to the dashboard or
  assistant.
- For completed sales, use the stored selling-price and unit-cost snapshots. Exclude cancelled sales.
- Use one inclusive `from`/`to` date range consistently across revenue, COGS, profit, and margin.
- The backend exposes `GET /api/v1/sales/summary?from=YYYY-MM-DD&to=YYYY-MM-DD` for Owner reports.
  It calculates these metrics from completed sales and returns a synthetic-data source label.
  This endpoint does not replace the read-only operational data access required for Data Science.
- Proposed metric definitions:
  - Revenue: sum of `qty * unit_price_snapshot`.
  - COGS: sum of `qty * unit_cost_snapshot`.
  - Gross profit: revenue minus COGS.
  - Gross margin: gross profit divided by revenue; return `null` when revenue is zero.

The current operational schema is provisional. Coordinate table/field mapping and read-only access
with the backend owner before connecting a service to a shared database. Do not put database
credentials in notebooks, source control, or frontend code.

## Remaining Data Science work

1. Build a cleaning/EDA pipeline and document assumptions and limitations.
2. Compare at least two model configurations using the same split and metrics, as required by the
   Project Plan.
3. Record measured results from the synthetic fixture as synthetic-only results.
4. Define the analytics output contract with the backend before dashboard integration.
