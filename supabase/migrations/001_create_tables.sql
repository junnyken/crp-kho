-- ============================================================
-- Migration 001: Create core tables
-- Products, Customers, Orders
-- ============================================================

-- Enable uuid generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- -----------------------------------------------------------
-- 1. PRODUCTS
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS products (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  name          VARCHAR(255) NOT NULL,
  sku           VARCHAR(100) NOT NULL UNIQUE,
  cost_price    DECIMAL(15,2) NOT NULL DEFAULT 0 CHECK (cost_price >= 0),
  sale_price    DECIMAL(15,2) NOT NULL DEFAULT 0 CHECK (sale_price >= 0),
  current_stock INT          NOT NULL DEFAULT 0,
  min_stock     INT          NOT NULL DEFAULT 5,
  image_url     TEXT,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

COMMENT ON TABLE products IS 'Inventory product catalogue';
COMMENT ON COLUMN products.sku IS 'Stock Keeping Unit – unique product code';

-- -----------------------------------------------------------
-- 2. CUSTOMERS
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS customers (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name     VARCHAR(255) NOT NULL,
  phone         VARCHAR(20)  NOT NULL UNIQUE,
  social_link   TEXT,
  total_spent   DECIMAL(15,2) NOT NULL DEFAULT 0,
  rank          VARCHAR(20)  NOT NULL DEFAULT 'Bronze'
                  CHECK (rank IN ('Bronze', 'Silver', 'Gold')),
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

COMMENT ON TABLE customers IS 'Customer directory with loyalty rank';

-- -----------------------------------------------------------
-- 3. ORDERS
-- -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS orders (
  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id   UUID        NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  total_amount  DECIMAL(15,2) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
  status        VARCHAR(20)  NOT NULL DEFAULT 'Pending'
                  CHECK (status IN ('Pending', 'Completed', 'Cancelled')),
  sales_channel VARCHAR(20)  NOT NULL
                  CHECK (sales_channel IN ('Web', 'Facebook', 'Zalo')),
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

COMMENT ON TABLE orders IS 'Sales orders linked to customers';

-- Index for fast customer order lookups
CREATE INDEX IF NOT EXISTS idx_orders_customer_id ON orders(customer_id);

-- -----------------------------------------------------------
-- Auto-update `updated_at` on any row change
-- -----------------------------------------------------------
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON products
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trg_customers_updated_at
  BEFORE UPDATE ON customers
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON orders
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
