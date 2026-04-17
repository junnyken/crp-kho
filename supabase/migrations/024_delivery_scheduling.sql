-- ================================================================
-- Sprint 10: Add delivery scheduling columns to orders table
-- ================================================================

ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS delivery_date    DATE,
  ADD COLUMN IF NOT EXISTS delivery_note    TEXT,
  ADD COLUMN IF NOT EXISTS delivery_status  VARCHAR(20) DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS delivered_at     TIMESTAMPTZ;

-- Index for delivery date queries (dashboard widget, notifications)
CREATE INDEX IF NOT EXISTS idx_orders_delivery_date
  ON orders (delivery_date)
  WHERE delivery_status != 'delivered';

-- Verify
SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_name = 'orders'
  AND column_name IN ('delivery_date', 'delivery_note', 'delivery_status', 'delivered_at');
