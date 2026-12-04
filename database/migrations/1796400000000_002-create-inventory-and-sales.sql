-- Up Migration
-- Provisional contract for local development and synthetic tests.
-- Review field names and receipt rules before shared/production use.
CREATE TABLE categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE suppliers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL UNIQUE,
  is_active boolean NOT NULL DEFAULT true,
  is_synthetic boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE medicines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  name text NOT NULL,
  unit text NOT NULL,
  selling_price numeric(14,2) NOT NULL CHECK (selling_price >= 0),
  is_active boolean NOT NULL DEFAULT true,
  is_synthetic boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_medicines_category_active ON medicines (category_id, is_active);
CREATE INDEX idx_medicines_name ON medicines (name);

CREATE TABLE goods_receipts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier_id uuid NOT NULL REFERENCES suppliers(id) ON DELETE RESTRICT,
  invoice_no text NOT NULL,
  received_by uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  is_synthetic boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (supplier_id, invoice_no)
);
CREATE INDEX idx_goods_receipts_created_at ON goods_receipts (created_at DESC);

CREATE TABLE batches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  medicine_id uuid NOT NULL REFERENCES medicines(id) ON DELETE RESTRICT,
  batch_number text NOT NULL,
  qty_on_hand integer NOT NULL CHECK (qty_on_hand >= 0),
  unit_cost numeric(14,2) NOT NULL CHECK (unit_cost >= 0),
  expires_on date NOT NULL,
  is_synthetic boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_batches_medicine_fefo ON batches (medicine_id, expires_on, id);
CREATE INDEX idx_batches_expiry ON batches (expires_on);

CREATE TABLE goods_receipt_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  receipt_id uuid NOT NULL REFERENCES goods_receipts(id) ON DELETE RESTRICT,
  medicine_id uuid NOT NULL REFERENCES medicines(id) ON DELETE RESTRICT,
  batch_id uuid NOT NULL REFERENCES batches(id) ON DELETE RESTRICT,
  qty integer NOT NULL CHECK (qty > 0),
  unit_cost numeric(14,2) NOT NULL CHECK (unit_cost >= 0)
);
CREATE INDEX idx_goods_receipt_items_receipt ON goods_receipt_items (receipt_id);

CREATE TABLE stock_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id uuid NOT NULL REFERENCES batches(id) ON DELETE RESTRICT,
  medicine_id uuid NOT NULL REFERENCES medicines(id) ON DELETE RESTRICT,
  movement_type text NOT NULL CHECK (
    movement_type IN ('penerimaan', 'penjualan', 'pembatalan', 'opname', 'koreksi')
  ),
  qty_delta integer NOT NULL CHECK (qty_delta <> 0),
  reason text,
  ref_type text,
  ref_id uuid,
  actor_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_stock_movements_batch_time ON stock_movements (batch_id, created_at DESC);
CREATE INDEX idx_stock_movements_ref ON stock_movements (ref_type, ref_id);

CREATE TABLE price_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  medicine_id uuid NOT NULL REFERENCES medicines(id) ON DELETE RESTRICT,
  old_price numeric(14,2),
  new_price numeric(14,2) NOT NULL CHECK (new_price >= 0),
  reason text,
  actor_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_price_history_medicine_time ON price_history (medicine_id, created_at DESC);

CREATE TABLE sales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_no text NOT NULL UNIQUE,
  cashier_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  status text NOT NULL DEFAULT 'selesai' CHECK (status IN ('selesai', 'dibatalkan')),
  total numeric(14,2) NOT NULL CHECK (total >= 0),
  idempotency_key text NOT NULL,
  is_synthetic boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (cashier_id, idempotency_key)
);
CREATE INDEX idx_sales_created_at ON sales (created_at DESC);

CREATE TABLE sale_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id uuid NOT NULL REFERENCES sales(id) ON DELETE RESTRICT,
  medicine_id uuid NOT NULL REFERENCES medicines(id) ON DELETE RESTRICT,
  batch_id uuid NOT NULL REFERENCES batches(id) ON DELETE RESTRICT,
  qty integer NOT NULL CHECK (qty > 0),
  unit_price_snapshot numeric(14,2) NOT NULL CHECK (unit_price_snapshot >= 0),
  unit_cost_snapshot numeric(14,2) NOT NULL CHECK (unit_cost_snapshot >= 0)
);
CREATE INDEX idx_sale_items_sale ON sale_items (sale_id);

CREATE TABLE idempotency_keys (
  key text NOT NULL,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
  request_hash text NOT NULL,
  response_snapshot jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, key)
);

-- Down Migration
DROP TABLE idempotency_keys;
DROP TABLE sale_items;
DROP TABLE sales;
DROP TABLE price_history;
DROP TABLE stock_movements;
DROP TABLE goods_receipt_items;
DROP TABLE batches;
DROP TABLE goods_receipts;
DROP TABLE medicines;
DROP TABLE suppliers;
DROP TABLE categories;
