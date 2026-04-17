-- ============================================================
-- StockMate Pro — Migration 011: Triggers & Automated Logic
-- ============================================================

-- ─────────────────────────────────────────────
-- TRIGGER 1: handle_order_completed()
-- Fires AFTER UPDATE on orders when status → 'Hoàn thành'
--
-- Actions:
--   1. Trừ current_stock cho từng sản phẩm trong đơn
--   2. Tạo notification nếu tồn kho <= min_stock
--   3. Cộng total_spent + order_count cho khách hàng
--   4. Tính lại rank khách hàng
-- ─────────────────────────────────────────────

CREATE OR REPLACE FUNCTION handle_order_completed()
RETURNS TRIGGER AS $$
DECLARE
  item        RECORD;
  v_new_stock INT;
  v_total     BIGINT;
  v_rank      VARCHAR(20);
BEGIN
  -- Only fire when status changes TO 'Hoàn thành'
  IF NEW.status = 'Hoàn thành' AND OLD.status <> 'Hoàn thành' THEN

    -- 1. Trừ tồn kho + 2. Cảnh báo low stock
    FOR item IN
      SELECT oi.product_id, oi.quantity
        FROM order_items oi
       WHERE oi.order_id = NEW.id
    LOOP
      -- Trừ stock
      UPDATE products
         SET current_stock = current_stock - item.quantity
       WHERE id = item.product_id
      RETURNING current_stock INTO v_new_stock;

      -- Cảnh báo nếu tồn kho thấp
      IF v_new_stock IS NOT NULL THEN
        INSERT INTO notifications (type, title, message, ref_id)
        SELECT
          'low_stock',
          'Cảnh báo tồn kho thấp',
          'Sản phẩm "' || p.name || '" chỉ còn ' || v_new_stock || ' ' || p.unit,
          p.id
        FROM products p
        WHERE p.id = item.product_id
          AND v_new_stock <= p.min_stock;
      END IF;
    END LOOP;

    -- 3. Cập nhật total_spent + order_count
    IF NEW.customer_id IS NOT NULL THEN
      UPDATE customers
         SET total_spent = total_spent + NEW.total_amount,
             order_count = order_count + 1
       WHERE id = NEW.customer_id;

      -- 4. Tính lại rank
      SELECT total_spent INTO v_total
        FROM customers
       WHERE id = NEW.customer_id;

      v_rank := CASE
        WHEN v_total >= 50000000 THEN 'Kim cương'
        WHEN v_total >= 30000000 THEN 'Vàng'
        WHEN v_total >= 10000000 THEN 'Bạc'
        ELSE 'Đồng'
      END;

      UPDATE customers SET rank = v_rank WHERE id = NEW.customer_id;
    END IF;

    -- Notification cho đơn hoàn thành
    INSERT INTO notifications (type, title, message, ref_id)
    VALUES (
      'new_order',
      'Đơn hàng hoàn thành',
      'Đơn #' || LEFT(NEW.id::TEXT, 8) || ' đã hoàn thành — ' ||
        TO_CHAR(NEW.total_amount, 'FM999,999,999,999') || ' ₫',
      NEW.id
    );

  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_order_completed
  AFTER UPDATE ON orders
  FOR EACH ROW
  EXECUTE FUNCTION handle_order_completed();


-- ─────────────────────────────────────────────
-- TRIGGER 2: handle_stock_import()
-- Fires AFTER INSERT on stock_import_items
-- → Cộng current_stock cho sản phẩm
-- ─────────────────────────────────────────────

CREATE OR REPLACE FUNCTION handle_stock_import()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE products
     SET current_stock = current_stock + NEW.quantity
   WHERE id = NEW.product_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_stock_import
  AFTER INSERT ON stock_import_items
  FOR EACH ROW
  EXECUTE FUNCTION handle_stock_import();


-- ─────────────────────────────────────────────
-- Helper: auto-update updated_at (optional utility)
-- ─────────────────────────────────────────────

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;
