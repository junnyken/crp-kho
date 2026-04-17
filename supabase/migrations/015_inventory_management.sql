-- ============================================================
-- StockMate Pro — Inventory Management & Supplier Extensions
-- Run AFTER 014_product_management.sql
-- ============================================================

-- ─── 1. Stock Movement Log ───
CREATE TABLE IF NOT EXISTS stock_movements (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id      UUID REFERENCES products(id),
  type            VARCHAR(30) NOT NULL
                  CHECK (type IN ('import','sale','adjust_add','adjust_sub','return','damage')),
  quantity        INT NOT NULL,
  stock_before    INT NOT NULL,
  stock_after     INT NOT NULL,
  unit_price      BIGINT,
  reference_id    UUID,
  reference_code  VARCHAR(50),
  note            TEXT,
  created_by      UUID REFERENCES users(id),
  created_at      TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_stock_movements_product ON stock_movements(product_id);
CREATE INDEX IF NOT EXISTS idx_stock_movements_type    ON stock_movements(type);
CREATE INDEX IF NOT EXISTS idx_stock_movements_date    ON stock_movements(created_at DESC);

-- ─── 2. Stock Adjustments ───
CREATE TABLE IF NOT EXISTS stock_adjustments (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id  UUID REFERENCES products(id),
  type        VARCHAR(20) CHECK (type IN ('add','subtract','damage','return')),
  quantity    INT NOT NULL,
  reason      TEXT NOT NULL,
  approved_by UUID REFERENCES users(id),
  created_by  UUID REFERENCES users(id),
  created_at  TIMESTAMPTZ DEFAULT now()
);

-- ─── 3. Supplier column additions ───
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS tax_code        VARCHAR(20);
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS bank_account    VARCHAR(50);
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS bank_name       VARCHAR(100);
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS payment_terms   VARCHAR(100);
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS total_purchased BIGINT DEFAULT 0;
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS is_active       BOOLEAN DEFAULT true;
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS updated_at      TIMESTAMPTZ DEFAULT now();

-- ─── 4. Import code sequence + generator ───
CREATE SEQUENCE IF NOT EXISTS import_seq START 1;

CREATE OR REPLACE FUNCTION generate_import_code()
RETURNS TEXT AS $$
BEGIN
  RETURN 'IMP-' ||
    TO_CHAR(NOW(), 'YYYYMMDD') || '-' ||
    LPAD(NEXTVAL('import_seq')::TEXT, 4, '0');
END;
$$ LANGUAGE plpgsql;

-- stock_imports additions
ALTER TABLE stock_imports ADD COLUMN IF NOT EXISTS
  code TEXT UNIQUE DEFAULT generate_import_code();
ALTER TABLE stock_imports ADD COLUMN IF NOT EXISTS
  status VARCHAR(20) DEFAULT 'Hoàn thành'
  CHECK (status IN ('Nháp','Hoàn thành','Đã huỷ'));
ALTER TABLE stock_imports ADD COLUMN IF NOT EXISTS
  payment_status VARCHAR(30) DEFAULT 'Chưa thanh toán'
  CHECK (payment_status IN ('Chưa thanh toán','Đã thanh toán','Thanh toán một phần'));
ALTER TABLE stock_imports ADD COLUMN IF NOT EXISTS
  paid_amount BIGINT DEFAULT 0;
ALTER TABLE stock_imports ADD COLUMN IF NOT EXISTS
  expected_date DATE;

-- ─── 5. TRIGGER: Log stock movement on import ───
CREATE OR REPLACE FUNCTION log_stock_import_movement()
RETURNS TRIGGER AS $$
DECLARE
  v_stock_before INT;
  v_import_code TEXT;
  v_imported_by UUID;
BEGIN
  SELECT current_stock INTO v_stock_before
  FROM products WHERE id = NEW.product_id;

  SELECT code, imported_by INTO v_import_code, v_imported_by
  FROM stock_imports WHERE id = NEW.import_id;

  INSERT INTO stock_movements (
    product_id, type, quantity,
    stock_before, stock_after,
    unit_price, reference_id,
    reference_code, created_by
  ) VALUES (
    NEW.product_id, 'import', NEW.quantity,
    v_stock_before, v_stock_before + NEW.quantity,
    NEW.cost_price, NEW.import_id,
    v_import_code, v_imported_by
  );

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_log_import_movement ON stock_import_items;
CREATE TRIGGER trg_log_import_movement
  AFTER INSERT ON stock_import_items
  FOR EACH ROW
  EXECUTE FUNCTION log_stock_import_movement();

-- ─── 6. TRIGGER: Log stock movement on sale (order completed) ───
CREATE OR REPLACE FUNCTION log_sale_movement()
RETURNS TRIGGER AS $$
DECLARE
  item RECORD;
  v_stock_before INT;
BEGIN
  IF NEW.status = 'Hoàn thành' AND OLD.status != 'Hoàn thành' THEN
    FOR item IN
      SELECT oi.product_id, oi.quantity, oi.sale_price
      FROM order_items oi WHERE oi.order_id = NEW.id
    LOOP
      SELECT current_stock INTO v_stock_before
      FROM products WHERE id = item.product_id;

      INSERT INTO stock_movements (
        product_id, type, quantity,
        stock_before, stock_after,
        unit_price, reference_id,
        reference_code, created_by
      ) VALUES (
        item.product_id, 'sale', item.quantity,
        v_stock_before, v_stock_before - item.quantity,
        item.sale_price, NEW.id, NEW.code,
        NEW.created_by
      );
    END LOOP;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_log_sale_movement ON orders;
CREATE TRIGGER trg_log_sale_movement
  AFTER UPDATE ON orders
  FOR EACH ROW
  EXECUTE FUNCTION log_sale_movement();

-- ─── 7. TRIGGER: Update supplier total_purchased ───
CREATE OR REPLACE FUNCTION update_supplier_total()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'Hoàn thành' AND (OLD.status IS NULL OR OLD.status != 'Hoàn thành') THEN
    UPDATE suppliers
    SET total_purchased = total_purchased + NEW.total_cost
    WHERE id = NEW.supplier_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_update_supplier_total ON stock_imports;
CREATE TRIGGER trg_update_supplier_total
  AFTER INSERT OR UPDATE ON stock_imports
  FOR EACH ROW
  WHEN (NEW.supplier_id IS NOT NULL)
  EXECUTE FUNCTION update_supplier_total();
