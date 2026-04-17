-- ============================================================
-- StockMate Pro -> TapHoa Pro — Migration 025: Grocery Schema
-- ============================================================

-- 1. Cập nhật bảng products
ALTER TABLE products ADD COLUMN IF NOT EXISTS barcode VARCHAR(50);
ALTER TABLE products ADD COLUMN IF NOT EXISTS unit_box VARCHAR(20);
ALTER TABLE products ADD COLUMN IF NOT EXISTS qty_per_box INTEGER DEFAULT 1;
ALTER TABLE products ADD COLUMN IF NOT EXISTS unit_pack VARCHAR(20);
ALTER TABLE products ADD COLUMN IF NOT EXISTS qty_per_pack INTEGER DEFAULT 1;
ALTER TABLE products ADD COLUMN IF NOT EXISTS unit_single VARCHAR(20);
ALTER TABLE products ADD COLUMN IF NOT EXISTS cost_box BIGINT;
ALTER TABLE products ADD COLUMN IF NOT EXISTS price_box BIGINT;
ALTER TABLE products ADD COLUMN IF NOT EXISTS price_pack BIGINT;
ALTER TABLE products ADD COLUMN IF NOT EXISTS price_single BIGINT;
ALTER TABLE products ADD COLUMN IF NOT EXISTS expiry_alert_days INTEGER DEFAULT 30;
ALTER TABLE products ADD COLUMN IF NOT EXISTS supplier_id UUID REFERENCES suppliers(id);
ALTER TABLE products ADD COLUMN IF NOT EXISTS brand VARCHAR(100);
ALTER TABLE products ADD COLUMN IF NOT EXISTS origin VARCHAR(100);
ALTER TABLE products ADD COLUMN IF NOT EXISTS storage_location VARCHAR(50);

-- 2. Thêm bảng product_batches (lô hàng)
CREATE TABLE IF NOT EXISTS product_batches (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id      UUID REFERENCES products(id),
  batch_code      VARCHAR(50),           
  manufactured_at DATE,                  
  expired_at      DATE NOT NULL,         
  quantity        INTEGER NOT NULL,
  cost_price      BIGINT,
  status          VARCHAR(20) DEFAULT 'active',
  created_at      TIMESTAMPTZ DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_product_batches_product_id ON product_batches(product_id);

-- 3. Thêm bảng shifts (ca làm việc)
CREATE TABLE IF NOT EXISTS shifts (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cashier_id      UUID REFERENCES users(id),
  opened_at       TIMESTAMPTZ DEFAULT now(),
  closed_at       TIMESTAMPTZ,
  opening_cash    BIGINT DEFAULT 0,    
  closing_cash    BIGINT,              
  total_sales     BIGINT DEFAULT 0,
  total_orders    INTEGER DEFAULT 0,
  status          VARCHAR(20) DEFAULT 'open'
);

-- 4. Cập nhật bảng orders
ALTER TABLE orders DROP COLUMN IF EXISTS delivery_date;
ALTER TABLE orders DROP COLUMN IF EXISTS delivery_note;
ALTER TABLE orders DROP COLUMN IF EXISTS delivery_status;

ALTER TABLE orders ADD COLUMN IF NOT EXISTS order_type VARCHAR(20) DEFAULT 'retail';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS cash_received BIGINT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS change_amount BIGINT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS cashier_id UUID REFERENCES users(id);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS shift_id UUID REFERENCES shifts(id);

-- Gỡ bỏ check của payment_method để mở rộng (thêm QR, etc)
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_payment_method_check;

-- 5. Cập nhật danh mục
INSERT INTO categories (name, icon) VALUES 
('Nước ngọt', 'coffee'), ('Mì gói', 'cookie'), ('Bánh kẹo', 'cookie'),
('Gia vị', 'apple'), ('Bột giặt', 'heart'), ('Sữa', 'coffee')
ON CONFLICT DO NOTHING;
