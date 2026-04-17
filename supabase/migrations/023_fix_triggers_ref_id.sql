-- ============================================================
-- Fix handle_order_completed trigger to not cast ref_id to text
-- ============================================================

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
