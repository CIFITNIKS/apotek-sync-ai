-- Up Migration
ALTER TABLE sales
  ADD COLUMN payment_method text NOT NULL DEFAULT 'tunai'
  CHECK (payment_method IN ('tunai', 'qris', 'debit', 'transfer'));

-- Down Migration
ALTER TABLE sales DROP COLUMN payment_method;
