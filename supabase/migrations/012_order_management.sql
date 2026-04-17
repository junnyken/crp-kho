-- ============================================================
-- StockMate Pro — Order Management Extensions
-- Run AFTER 010_stockmate_schema.sql and 011_stockmate_triggers.sql
-- ============================================================

-- ─── 1. Human-readable Order Code Sequence ───
CREATE SEQUENCE IF NOT EXISTS order_seq START 1;

CREATE OR REPLACE FUNCTION generate_order_code()
RETURNS TEXT AS $$
BEGIN
  RETURN 'SM-' ||
    TO_CHAR(NOW(), 'YYYYMMDD') || '-' ||
    LPAD(NEXTVAL('order_seq')::TEXT, 4, '0');
END;
$$ LANGUAGE plpgsql;

-- Add code + cancel_reason + completed_at to orders
ALTER TABLE orders ADD COLUMN IF NOT EXISTS code          TEXT UNIQUE DEFAULT generate_order_code();
ALTER TABLE orders ADD COLUMN IF NOT EXISTS cancel_reason TEXT;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS completed_at  TIMESTAMPTZ;

-- ─── 2. Payment Logs Table ───
CREATE TABLE IF NOT EXISTS payment_logs (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id        UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  amount          BIGINT NOT NULL CHECK (amount > 0),
  payment_method  VARCHAR(30) DEFAULT 'Tiền mặt',
  note            TEXT,
  recorded_by     UUID REFERENCES users(id),
  created_at      TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_payment_logs_order ON payment_logs(order_id);

-- ─── 3. Update trigger to set completed_at ───
CREATE OR REPLACE FUNCTION handle_order_completed()
RETURNS TRIGGER AS $$
DECLARE
  item     RECORD;
  cust_id  UUID;
  spent    BIGINT;
  new_rank VARCHAR(20);
BEGIN
  -- Only fire when status changes to 'Hoàn thành'
  IF NEW.status = 'Hoàn thành' AND (OLD.status IS NULL OR OLD.status != 'Hoàn thành') THEN

    -- ★ Set completed_at timestamp
    NEW.completed_at := NOW();

    -- ① Trừ kho — Deduct stock for each item
    FOR item IN SELECT oi.product_id, oi.quantity, p.name, p.current_stock, p.min_stock
                FROM order_items oi
                JOIN products p ON p.id = oi.product_id
                WHERE oi.order_id = NEW.id
    LOOP
      UPDATE products
      SET current_stock = current_stock - item.quantity
      WHERE id = item.product_id;

      -- ② Cảnh báo tồn kho thấp
      IF (item.current_stock - item.quantity) <= item.min_stock THEN
        INSERT INTO notifications (type, title, message, ref_id)
        VALUES (
          'low_stock',
          'Cảnh báo tồn kho thấp',
          'Sản phẩm "' || item.name || '" chỉ còn ' || (item.current_stock - item.quantity) || ' sản phẩm',
          item.product_id
        );
      END IF;
    END LOOP;

    -- ③ Cập nhật total_spent + order_count cho customer
    IF NEW.customer_id IS NOT NULL THEN
      UPDATE customers
      SET total_spent = total_spent + NEW.total_amount,
          order_count = order_count + 1
      WHERE id = NEW.customer_id;

      -- ④ Tính hạng khách hàng
      SELECT total_spent INTO spent FROM customers WHERE id = NEW.customer_id;

      IF spent >= 50000000 THEN new_rank := 'Kim cương';
      ELSIF spent >= 30000000 THEN new_rank := 'Vàng';
      ELSIF spent >= 10000000 THEN new_rank := 'Bạc';
      ELSE new_rank := 'Đồng';
      END IF;

      UPDATE customers SET rank = new_rank WHERE id = NEW.customer_id;

      -- ⑤ Notification đơn hàng mới hoàn thành
      INSERT INTO notifications (type, title, message, ref_id)
      VALUES (
        'new_order',
        'Đơn hàng hoàn thành',
        'Đơn #' || COALESCE(NEW.code, LEFT(NEW.id::TEXT, 8)) || ' — ' || NEW.total_amount || ' ₫',
        NEW.id
      );
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Re-create trigger (safe: DROP IF EXISTS first)
DROP TRIGGER IF EXISTS trg_order_completed ON orders;
CREATE TRIGGER trg_order_completed
  BEFORE UPDATE ON orders
  FOR EACH ROW
  EXECUTE FUNCTION handle_order_completed();

-- ─── 4. RPC: Get order with full details (for getOrderById) ───
CREATE OR REPLACE FUNCTION get_order_detail(p_order_id UUID)
RETURNS JSON AS $$
DECLARE
  result JSON;
BEGIN
  SELECT json_build_object(
    'id', o.id,
    'code', o.code,
    'customer_id', o.customer_id,
    'created_by', o.created_by,
    'subtotal', o.subtotal,
    'discount', o.discount,
    'total_amount', o.total_amount,
    'paid_amount', o.paid_amount,
    'debt_amount', o.debt_amount,
    'payment_method', o.payment_method,
    'payment_status', o.payment_status,
    'status', o.status,
    'sales_channel', o.sales_channel,
    'note', o.note,
    'cancel_reason', o.cancel_reason,
    'completed_at', o.completed_at,
    'created_at', o.created_at,
    'customer', CASE WHEN c.id IS NOT NULL THEN json_build_object(
      'id', c.id, 'full_name', c.full_name, 'phone', c.phone,
      'rank', c.rank, 'total_spent', c.total_spent
    ) ELSE NULL END,
    'staff', CASE WHEN u.id IS NOT NULL THEN json_build_object(
      'id', u.id, 'full_name', u.full_name
    ) ELSE NULL END,
    'items', COALESCE((
      SELECT json_agg(json_build_object(
        'id', oi.id,
        'product_id', oi.product_id,
        'product_name', p.name,
        'product_image', p.image_url,
        'sku', p.sku,
        'unit', p.unit,
        'quantity', oi.quantity,
        'sale_price', oi.sale_price,
        'cost_price', oi.cost_price,
        'total', oi.total,
        'profit', oi.profit
      ) ORDER BY oi.id)
      FROM order_items oi
      JOIN products p ON p.id = oi.product_id
      WHERE oi.order_id = o.id
    ), '[]'::json),
    'payment_logs', COALESCE((
      SELECT json_agg(json_build_object(
        'id', pl.id,
        'amount', pl.amount,
        'payment_method', pl.payment_method,
        'note', pl.note,
        'recorded_by', ru.full_name,
        'created_at', pl.created_at
      ) ORDER BY pl.created_at)
      FROM payment_logs pl
      LEFT JOIN users ru ON ru.id = pl.recorded_by
      WHERE pl.order_id = o.id
    ), '[]'::json)
  ) INTO result
  FROM orders o
  LEFT JOIN customers c ON c.id = o.customer_id
  LEFT JOIN users u ON u.id = o.created_by
  WHERE o.id = p_order_id;

  RETURN result;
END;
$$ LANGUAGE plpgsql;
