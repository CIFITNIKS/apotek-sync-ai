# Database

PostgreSQL is the source of truth for operational data. Schema changes must be delivered as
versioned migrations; do not edit an already-applied migration.

## Local development

From the repository root in PowerShell:

```powershell
Copy-Item .env.example .env
```

Replace the sample local database password in `.env`, including its value in `DATABASE_URL`.
Then start PostgreSQL:

```powershell
npm run db:up
```

Check the service and stop it with:

```powershell
docker compose --env-file .env -f database/compose.yaml ps
npm run db:down
```

Migration tooling is wired to `database/migrations`. The initial migration creates only `users` and
`audit_logs`. Run it after PostgreSQL is available:

```powershell
npm run db:migrate
```

The Week 1 sales-validation adapter currently assumes
`medicines(id, selling_price, is_active)`; it does not read a medicine name. This is a provisional
field mapping for synthetic testing only. The initial migration does not create `medicines` or
`batches`, so the adapter is not yet integrated with the development database. Confirm the schema
with the medicine/batch owner before treating the endpoint as integrated. It does not write stock or
create a sale. Inventory-linked sales migrations must follow the agreed `medicines`/`batches` schema
and must not duplicate or pre-empt the medicine/batch owner's migration.
