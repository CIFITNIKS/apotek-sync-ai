-- Up Migration
-- Skema analytics (kontrak: agent/APOTEKSYNC_ERD_KONTRAK_v1.md bagian 4-5).
-- Ditulis oleh DS (ds_writer), dibaca Express (owner aplikasi), tabel operasional dibaca DS read-only (ds_reader).

CREATE SCHEMA IF NOT EXISTS analytics;

CREATE TABLE analytics.monthly_sales_metrics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  month date NOT NULL UNIQUE,
  revenue numeric(14,2) NOT NULL DEFAULT 0,
  cogs numeric(14,2) NOT NULL DEFAULT 0,
  gross_profit numeric(14,2) NOT NULL DEFAULT 0,
  gross_margin numeric(6,5),
  transaction_count integer NOT NULL DEFAULT 0,
  units_sold integer NOT NULL DEFAULT 0,
  generated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE analytics.medicine_sales_monthly (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  month date NOT NULL,
  medicine_id uuid NOT NULL REFERENCES medicines(id) ON DELETE RESTRICT,
  qty_sold integer NOT NULL DEFAULT 0,
  revenue numeric(14,2) NOT NULL DEFAULT 0,
  generated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (month, medicine_id)
);

CREATE TABLE analytics.medicine_forecasts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  target_month date NOT NULL,
  medicine_id uuid NOT NULL REFERENCES medicines(id) ON DELETE RESTRICT,
  predicted_qty integer NOT NULL,
  lower_bound integer,
  upper_bound integer,
  confidence numeric(4,3),
  model_version text NOT NULL,
  generated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (target_month, medicine_id, model_version)
);

CREATE TABLE analytics.restock_recommendations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  medicine_id uuid NOT NULL REFERENCES medicines(id) ON DELETE RESTRICT,
  avg_daily_sales_30d numeric(8,2) NOT NULL DEFAULT 0,
  available_stock integer NOT NULL DEFAULT 0,
  days_of_cover numeric(8,2),
  suggested_qty integer NOT NULL DEFAULT 0,
  is_assumption boolean NOT NULL DEFAULT true,
  rule_version text NOT NULL,
  generated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (medicine_id, rule_version)
);

-- Trigger teknis: isi updated_at otomatis (bagian 6 kontrak; satu-satunya trigger).
CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_users_updated_at ON public.users;
CREATE TRIGGER trg_users_updated_at
  BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_suppliers_updated_at ON public.suppliers;
CREATE TRIGGER trg_suppliers_updated_at
  BEFORE UPDATE ON public.suppliers
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_medicines_updated_at ON public.medicines;
CREATE TRIGGER trg_medicines_updated_at
  BEFORE UPDATE ON public.medicines
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_batches_updated_at ON public.batches;
CREATE TRIGGER trg_batches_updated_at
  BEFORE UPDATE ON public.batches
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Role least-privilege (bagian 4b kontrak).
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'ds_reader') THEN
    CREATE ROLE ds_reader NOLOGIN;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'ds_writer') THEN
    CREATE ROLE ds_writer NOLOGIN;
  END IF;
END
$$;

GRANT USAGE ON SCHEMA public TO ds_reader;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO ds_reader;
ALTER DEFAULT PRIVILEGES FOR ROLE CURRENT_USER IN SCHEMA public
  GRANT SELECT ON TABLES TO ds_reader;

GRANT USAGE ON SCHEMA analytics TO ds_writer;
GRANT ALL ON SCHEMA analytics TO ds_writer;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA analytics TO ds_writer;
ALTER DEFAULT PRIVILEGES FOR ROLE CURRENT_USER IN SCHEMA analytics
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO ds_writer;

-- Down Migration
ALTER DEFAULT PRIVILEGES FOR ROLE CURRENT_USER IN SCHEMA analytics
  REVOKE SELECT, INSERT, UPDATE, DELETE ON TABLES FROM ds_writer;
ALTER DEFAULT PRIVILEGES FOR ROLE CURRENT_USER IN SCHEMA public
  REVOKE SELECT ON TABLES FROM ds_reader;

REVOKE SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA analytics FROM ds_writer;
REVOKE ALL ON SCHEMA analytics FROM ds_writer;
REVOKE USAGE ON SCHEMA analytics FROM ds_writer;
REVOKE SELECT ON ALL TABLES IN SCHEMA public FROM ds_reader;
REVOKE USAGE ON SCHEMA public FROM ds_reader;

DROP SCHEMA IF EXISTS analytics CASCADE;

DROP TRIGGER IF EXISTS trg_users_updated_at ON public.users;
DROP TRIGGER IF EXISTS trg_suppliers_updated_at ON public.suppliers;
DROP TRIGGER IF EXISTS trg_medicines_updated_at ON public.medicines;
DROP TRIGGER IF EXISTS trg_batches_updated_at ON public.batches;
DROP FUNCTION IF EXISTS public.set_updated_at();

DROP ROLE IF EXISTS ds_reader;
DROP ROLE IF EXISTS ds_writer;
