-- ============================================================
-- StockMate Pro — Product & Category Management Extensions
-- Run AFTER 010_stockmate_schema.sql
-- ============================================================

-- ─── 1. Additional columns on products ───
ALTER TABLE products ADD COLUMN IF NOT EXISTS brand       VARCHAR(100);
ALTER TABLE products ADD COLUMN IF NOT EXISTS origin      VARCHAR(100);
ALTER TABLE products ADD COLUMN IF NOT EXISTS weight      DECIMAL(10,3);
ALTER TABLE products ADD COLUMN IF NOT EXISTS tags        TEXT[] DEFAULT '{}';
ALTER TABLE products ADD COLUMN IF NOT EXISTS images      TEXT[] DEFAULT '{}';
ALTER TABLE products ADD COLUMN IF NOT EXISTS sold_count  INT DEFAULT 0;
ALTER TABLE products ADD COLUMN IF NOT EXISTS updated_at  TIMESTAMPTZ DEFAULT now();

-- ─── 2. Product Variants ───
CREATE TABLE IF NOT EXISTS product_variants (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id  UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  name        VARCHAR(100) NOT NULL,
  sku_suffix  VARCHAR(30),
  cost_price  BIGINT,
  sale_price  BIGINT,
  stock       INT DEFAULT 0,
  is_active   BOOLEAN DEFAULT true
);

CREATE INDEX IF NOT EXISTS idx_product_variants_pid ON product_variants(product_id);

-- ─── 3. SKU auto-sequence ───
CREATE SEQUENCE IF NOT EXISTS sku_seq START 1000;

-- ─── 4. TRIGGER: Auto update sold_count on order completion ───
CREATE OR REPLACE FUNCTION update_product_sold_count()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'Hoàn thành' AND OLD.status != 'Hoàn thành' THEN
    UPDATE products p
    SET sold_count = sold_count + oi.quantity
    FROM order_items oi
    WHERE oi.order_id = NEW.id
      AND oi.product_id = p.id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_update_sold_count ON orders;
CREATE TRIGGER trg_update_sold_count
  AFTER UPDATE ON orders
  FOR EACH ROW
  EXECUTE FUNCTION update_product_sold_count();

-- ─── 5. TRIGGER: Auto set updated_at ───
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_products_updated_at ON products;
CREATE TRIGGER trg_products_updated_at
  BEFORE UPDATE ON products
  FOR EACH ROW
  EXECUTE FUNCTION set_updated_at();

-- ─── 6. SKU Generator Function ───
CREATE OR REPLACE FUNCTION generate_sku(category_name TEXT)
RETURNS TEXT AS $$
DECLARE
  prefix TEXT;
  seq_val TEXT;
BEGIN
  prefix := UPPER(LEFT(REGEXP_REPLACE(category_name, '[^a-zA-Z]', '', 'g'), 3));
  IF LENGTH(prefix) < 3 THEN
    prefix := RPAD(prefix, 3, 'X');
  END IF;
  seq_val := LPAD(NEXTVAL('sku_seq')::TEXT, 4, '0');
  RETURN prefix || '-' || seq_val;
END;
$$ LANGUAGE plpgsql;

-- ─── 7. RPC: Get full product detail ───
CREATE OR REPLACE FUNCTION get_product_detail(p_product_id UUID)
RETURNS JSON AS $$
DECLARE
  result JSON;
BEGIN
  SELECT json_build_object(
    'product', row_to_json(p),
    'category', json_build_object('id', c.id, 'name', c.name, 'icon', c.icon),
    'variants', COALESCE((
      SELECT json_agg(row_to_json(v) ORDER BY v.name)
      FROM product_variants v WHERE v.product_id = p.id
    ), '[]'::json),
    'stock_status', CASE
      WHEN p.current_stock = 0             THEN 'out_of_stock'
      WHEN p.current_stock <= p.min_stock   THEN 'low_stock'
      ELSE 'in_stock'
    END,
    'margin_percent', ROUND(((p.sale_price - p.cost_price)::DECIMAL
                             / NULLIF(p.sale_price, 0)) * 100, 1),
    'sales_stats', json_build_object(
      'total_sold', p.sold_count,
      'total_revenue', COALESCE((
        SELECT SUM(oi.total)
        FROM order_items oi JOIN orders o ON o.id = oi.order_id
        WHERE oi.product_id = p.id AND o.status = 'Hoàn thành'
      ), 0),
      'avg_sale_price', COALESCE((
        SELECT ROUND(AVG(oi.sale_price))
        FROM order_items oi JOIN orders o ON o.id = oi.order_id
        WHERE oi.product_id = p.id AND o.status = 'Hoàn thành'
      ), 0),
      'last_sold_at', (
        SELECT MAX(o.created_at)
        FROM order_items oi JOIN orders o ON o.id = oi.order_id
        WHERE oi.product_id = p.id AND o.status = 'Hoàn thành'
      )
    )
  ) INTO result
  FROM products p
  LEFT JOIN categories c ON c.id = p.category_id
  WHERE p.id = p_product_id;

  RETURN result;
END;
$$ LANGUAGE plpgsql;
