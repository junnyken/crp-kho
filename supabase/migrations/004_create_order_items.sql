-- ============================================================
-- Migration 004: order_items table
-- Tracks individual products sold in each order
-- ============================================================

CREATE TABLE IF NOT EXISTS order_items (
  id              UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id        UUID          NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id      UUID          NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  quantity        INT           NOT NULL DEFAULT 1 CHECK (quantity > 0),
  price_at_time   DECIMAL(15,2) NOT NULL CHECK (price_at_time >= 0),
  created_at      TIMESTAMPTZ   NOT NULL DEFAULT now()
);

COMMENT ON TABLE  order_items IS 'Line items for each order — links orders to products';
COMMENT ON COLUMN order_items.price_at_time IS 'Snapshot of the sale price at the moment of sale';

-- Indexes for fast joins
CREATE INDEX IF NOT EXISTS idx_order_items_order_id   ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product_id ON order_items(product_id);
