-- ============================================================
-- StockMate Pro — Migration 010: Complete Schema
-- Vietnamese Sales & Inventory Management
-- Nội thất phụ kiện + Thịt bò nhập khẩu
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ─────────────────────────────────────────────
-- 1. USERS (Người dùng)
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS users (
  id          UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name   VARCHAR(100) NOT NULL,
  email       VARCHAR(100) UNIQUE NOT NULL,
  role        VARCHAR(20)  NOT NULL DEFAULT 'SALES'
              CHECK (role IN ('ADMIN', 'SALES')),
  avatar_url  TEXT,
  is_active   BOOLEAN      NOT NULL DEFAULT true,
  created_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

COMMENT ON TABLE users IS 'App users: ADMIN (full access) and SALES (sales staff)';

-- ─────────────────────────────────────────────
-- 2. CATEGORIES (Danh mục sản phẩm)
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS categories (
  id    UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  name  VARCHAR(100) NOT NULL,
  icon  VARCHAR(50)
);

COMMENT ON TABLE categories IS 'Product categories: Phụ kiện nội thất, Thịt bò nhập khẩu, etc.';

INSERT INTO categories (name, icon) VALUES
  ('Phụ kiện nội thất', 'sofa'),
  ('Thịt bò nhập khẩu', 'beef')
ON CONFLICT DO NOTHING;

-- ─────────────────────────────────────────────
-- 3. PRODUCTS (Sản phẩm)
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS products (
  id            UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  name          VARCHAR(200) NOT NULL,
  sku           VARCHAR(50)  UNIQUE NOT NULL,
  category_id   UUID         REFERENCES categories(id),
  description   TEXT,
  image_url     TEXT,
  cost_price    BIGINT       NOT NULL DEFAULT 0,
  sale_price    BIGINT       NOT NULL DEFAULT 0,
  current_stock INT          NOT NULL DEFAULT 0,
  min_stock     INT          NOT NULL DEFAULT 5,
  unit          VARCHAR(30)  NOT NULL DEFAULT 'cái',
  is_active     BOOLEAN      NOT NULL DEFAULT true,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

COMMENT ON TABLE  products IS 'Product catalogue with VND pricing (BIGINT)';
COMMENT ON COLUMN products.cost_price IS 'Giá vốn (VND)';
COMMENT ON COLUMN products.sale_price IS 'Giá bán (VND)';
COMMENT ON COLUMN products.unit IS 'Đơn vị: cái / kg / hộp / thùng';

CREATE INDEX IF NOT EXISTS idx_products_category   ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_sku        ON products(sku);

-- ─────────────────────────────────────────────
-- 4. SUPPLIERS (Nhà cung cấp)
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS suppliers (
  id           UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  name         VARCHAR(200) NOT NULL,
  phone        VARCHAR(20),
  email        VARCHAR(100),
  address      TEXT,
  contact_name VARCHAR(100),
  note         TEXT,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

COMMENT ON TABLE suppliers IS 'Danh sách nhà cung cấp';

-- ─────────────────────────────────────────────
-- 5. STOCK IMPORTS (Nhập kho)
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS stock_imports (
  id           UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  supplier_id  UUID         REFERENCES suppliers(id),
  imported_by  UUID         REFERENCES users(id),
  total_cost   BIGINT       NOT NULL DEFAULT 0,
  note         TEXT,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS stock_import_items (
  id          UUID    PRIMARY KEY DEFAULT gen_random_uuid(),
  import_id   UUID    NOT NULL REFERENCES stock_imports(id) ON DELETE CASCADE,
  product_id  UUID    NOT NULL REFERENCES products(id),
  quantity    INT     NOT NULL CHECK (quantity > 0),
  cost_price  BIGINT  NOT NULL CHECK (cost_price >= 0),
  total       BIGINT  GENERATED ALWAYS AS (quantity * cost_price) STORED
);

COMMENT ON TABLE stock_imports IS 'Phiếu nhập kho';
COMMENT ON TABLE stock_import_items IS 'Chi tiết phiếu nhập kho';

CREATE INDEX IF NOT EXISTS idx_stock_import_items_import  ON stock_import_items(import_id);
CREATE INDEX IF NOT EXISTS idx_stock_import_items_product ON stock_import_items(product_id);

-- ─────────────────────────────────────────────
-- 6. CUSTOMERS (Khách hàng)
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS customers (
  id           UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name    VARCHAR(100) NOT NULL,
  phone        VARCHAR(20)  UNIQUE,
  email        VARCHAR(100),
  address      TEXT,
  social_link  TEXT,
  source       VARCHAR(50)  NOT NULL DEFAULT 'Trực tiếp'
               CHECK (source IN ('Trực tiếp', 'Facebook', 'Zalo', 'Website', 'Giới thiệu')),
  total_spent  BIGINT       NOT NULL DEFAULT 0,
  order_count  INT          NOT NULL DEFAULT 0,
  rank         VARCHAR(20)  NOT NULL DEFAULT 'Đồng'
               CHECK (rank IN ('Đồng', 'Bạc', 'Vàng', 'Kim cương')),
  note         TEXT,
  created_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

COMMENT ON TABLE  customers IS 'Khách hàng — loyalty rank tự động cập nhật';
COMMENT ON COLUMN customers.source IS 'Nguồn khách: Trực tiếp / Facebook / Zalo / Website / Giới thiệu';
COMMENT ON COLUMN customers.rank IS 'Đồng (<10M) / Bạc (10-30M) / Vàng (30-50M) / Kim cương (>=50M)';

CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone);

-- ─────────────────────────────────────────────
-- 7. ORDERS (Đơn hàng)
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS orders (
  id              UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id     UUID         REFERENCES customers(id),
  created_by      UUID         REFERENCES users(id),
  subtotal        BIGINT       NOT NULL DEFAULT 0,
  discount        BIGINT       NOT NULL DEFAULT 0,
  total_amount    BIGINT       NOT NULL DEFAULT 0,
  paid_amount     BIGINT       NOT NULL DEFAULT 0,
  debt_amount     BIGINT       GENERATED ALWAYS AS (total_amount - paid_amount) STORED,
  payment_method  VARCHAR(30)  NOT NULL DEFAULT 'Tiền mặt'
                  CHECK (payment_method IN ('Tiền mặt', 'Chuyển khoản', 'Công nợ', 'Kết hợp')),
  payment_status  VARCHAR(20)  NOT NULL DEFAULT 'Chưa thanh toán'
                  CHECK (payment_status IN ('Chưa thanh toán', 'Thanh toán một phần', 'Đã thanh toán')),
  status          VARCHAR(20)  NOT NULL DEFAULT 'Đang xử lý'
                  CHECK (status IN ('Đang xử lý', 'Hoàn thành', 'Đã huỷ')),
  sales_channel   VARCHAR(30)  NOT NULL DEFAULT 'Trực tiếp'
                  CHECK (sales_channel IN ('Trực tiếp', 'Facebook', 'Zalo', 'Website')),
  note            TEXT,
  created_at      TIMESTAMPTZ  NOT NULL DEFAULT now()
);

COMMENT ON TABLE orders IS 'Đơn hàng — trigger tự động xử lý kho + rank khi Hoàn thành';

CREATE INDEX IF NOT EXISTS idx_orders_customer  ON orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_created_by ON orders(created_by);
CREATE INDEX IF NOT EXISTS idx_orders_status    ON orders(status);

-- ─────────────────────────────────────────────
-- 8. ORDER ITEMS (Chi tiết đơn hàng)
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS order_items (
  id          UUID    PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id    UUID    NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id  UUID    NOT NULL REFERENCES products(id),
  quantity    INT     NOT NULL CHECK (quantity > 0),
  sale_price  BIGINT  NOT NULL,
  cost_price  BIGINT  NOT NULL,
  total       BIGINT  GENERATED ALWAYS AS (quantity * sale_price) STORED,
  profit      BIGINT  GENERATED ALWAYS AS (quantity * (sale_price - cost_price)) STORED
);

COMMENT ON TABLE  order_items IS 'Chi tiết đơn — snapshot giá tại thời điểm bán';
COMMENT ON COLUMN order_items.total IS 'Tự tính: quantity × sale_price';
COMMENT ON COLUMN order_items.profit IS 'Tự tính: quantity × (sale_price - cost_price)';

CREATE INDEX IF NOT EXISTS idx_order_items_order   ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product ON order_items(product_id);

-- ─────────────────────────────────────────────
-- 9. NOTIFICATIONS (Thông báo)
-- ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS notifications (
  id         UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  type       VARCHAR(50)  NOT NULL,
  title      VARCHAR(200) NOT NULL,
  message    TEXT,
  is_read    BOOLEAN      NOT NULL DEFAULT false,
  ref_id     UUID,
  created_at TIMESTAMPTZ  NOT NULL DEFAULT now()
);

COMMENT ON TABLE  notifications IS 'System alerts: low_stock, vip_inactive, new_order';
COMMENT ON COLUMN notifications.type IS 'low_stock | vip_inactive | new_order';
COMMENT ON COLUMN notifications.ref_id IS 'ID sản phẩm / khách hàng / đơn hàng liên quan';

CREATE INDEX IF NOT EXISTS idx_notifications_type   ON notifications(type);
CREATE INDEX IF NOT EXISTS idx_notifications_unread ON notifications(is_read) WHERE is_read = false;
