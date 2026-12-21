-- Up Migration
CREATE TEMP TABLE _batch_canonical AS
SELECT DISTINCT ON (medicine_id, batch_number)
  id,
  medicine_id,
  batch_number
FROM batches
ORDER BY medicine_id, batch_number, expires_on, created_at, id;

CREATE TEMP TABLE _batch_merge AS
SELECT b.id AS duplicate_id, c.id AS canonical_id
FROM batches b
JOIN _batch_canonical c
  ON c.medicine_id = b.medicine_id
 AND c.batch_number = b.batch_number
WHERE b.id <> c.id;

UPDATE batches b
SET qty_on_hand = totals.total_qty, updated_at = now()
FROM (
  SELECT c.id, sum(b2.qty_on_hand) AS total_qty
  FROM _batch_canonical c
  JOIN batches b2
    ON b2.medicine_id = c.medicine_id
   AND b2.batch_number = c.batch_number
  GROUP BY c.id
) totals
WHERE b.id = totals.id;

UPDATE goods_receipt_items gri
SET batch_id = m.canonical_id
FROM _batch_merge m
WHERE gri.batch_id = m.duplicate_id;

UPDATE stock_movements sm
SET batch_id = m.canonical_id
FROM _batch_merge m
WHERE sm.batch_id = m.duplicate_id;

UPDATE sale_items si
SET batch_id = m.canonical_id
FROM _batch_merge m
WHERE si.batch_id = m.duplicate_id;

DELETE FROM batches b
USING _batch_merge m
WHERE b.id = m.duplicate_id;

DROP TABLE _batch_merge;
DROP TABLE _batch_canonical;

CREATE UNIQUE INDEX uq_batches_medicine_batch_number
ON batches (medicine_id, batch_number);

-- Down Migration
DROP INDEX IF EXISTS uq_batches_medicine_batch_number;
