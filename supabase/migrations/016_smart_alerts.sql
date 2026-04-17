-- ================================================================
-- 016: Smart Alert & Notification System
-- StockMate Pro — Hệ thống thông báo & cảnh báo thông minh
-- ================================================================

-- ============================================================
-- 1. NOTIFICATIONS TABLE
-- ============================================================
DROP TABLE IF EXISTS notifications CASCADE;

CREATE TABLE notifications (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type         VARCHAR(50) NOT NULL,
  severity     VARCHAR(20) DEFAULT 'info'
               CHECK (severity IN ('info','warning','critical','success')),
  title        VARCHAR(200) NOT NULL,
  message      TEXT NOT NULL,
  action_url   TEXT,
  action_label VARCHAR(50),
  ref_id       UUID,
  ref_type     VARCHAR(30),
  is_read      BOOLEAN DEFAULT false,
  is_dismissed BOOLEAN DEFAULT false,
  target_role  VARCHAR(20) DEFAULT 'ADMIN',
  created_at   TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_notifications_unread ON notifications(is_read, created_at DESC);
CREATE INDEX idx_notifications_type   ON notifications(type);
CREATE INDEX idx_notifications_ref    ON notifications(ref_id, ref_type);

-- ============================================================
-- 2. ALERT CONFIGS TABLE
-- ============================================================
CREATE TABLE alert_configs (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type        VARCHAR(50) UNIQUE NOT NULL,
  is_enabled  BOOLEAN DEFAULT true,
  threshold   INT,
  threshold2  INT,
  updated_by  UUID REFERENCES users(id),
  updated_at  TIMESTAMPTZ DEFAULT now()
);

INSERT INTO alert_configs (type, threshold, threshold2) VALUES
  ('low_stock',     5,   0),
  ('vip_inactive',  30,  60),
  ('debt_overdue',  7,   30),
  ('birthday',      0,   0),
  ('price_margin',  10,  5);

-- ============================================================
-- 3. Thêm cột birthday vào customers (nếu chưa có)
-- ============================================================
ALTER TABLE customers ADD COLUMN IF NOT EXISTS birthday DATE;
ALTER TABLE customers ADD COLUMN IF NOT EXISTS last_order_at TIMESTAMPTZ;

-- ============================================================
-- 4. ALERT GENERATOR FUNCTIONS
-- ============================================================

-- 4a. Low Stock Alerts
CREATE OR REPLACE FUNCTION check_low_stock_alerts()
RETURNS void AS $$
DECLARE
  product RECORD;
  cfg_enabled BOOLEAN;
BEGIN
  SELECT is_enabled INTO cfg_enabled FROM alert_configs WHERE type = 'low_stock';
  IF cfg_enabled = false THEN RETURN; END IF;

  FOR product IN
    SELECT p.id, p.name, p.current_stock, p.min_stock, p.unit
    FROM products p
    WHERE p.is_active = true
      AND p.current_stock <= p.min_stock
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM notifications
      WHERE ref_id = product.id AND type = 'low_stock'
        AND created_at > NOW() - INTERVAL '24 hours'
    ) THEN
      INSERT INTO notifications (type, severity, title, message, action_url, action_label, ref_id, ref_type, target_role)
      VALUES (
        'low_stock',
        CASE WHEN product.current_stock = 0 THEN 'critical' ELSE 'warning' END,
        CASE WHEN product.current_stock = 0
          THEN '❌ Hết hàng: ' || product.name
          ELSE '⚠️ Sắp hết: ' || product.name END,
        CASE WHEN product.current_stock = 0
          THEN 'Sản phẩm "' || product.name || '" đã hết hàng. Cần nhập kho ngay!'
          ELSE 'Còn ' || product.current_stock || ' ' || product.unit || ' (tối thiểu: ' || product.min_stock || ')' END,
        '/inventory?highlight=' || product.id,
        'Nhập kho ngay',
        product.id, 'product', 'ADMIN'
      );
    END IF;
  END LOOP;
END;
$$ LANGUAGE plpgsql;

-- 4b. VIP Inactive Alerts
CREATE OR REPLACE FUNCTION check_vip_inactive_alerts()
RETURNS void AS $$
DECLARE
  cust RECORD;
  warn_days INT;
  crit_days INT;
BEGIN
  SELECT is_enabled, threshold, threshold2 INTO warn_days, warn_days, crit_days
  FROM alert_configs WHERE type = 'vip_inactive';

  SELECT threshold, threshold2 INTO warn_days, crit_days FROM alert_configs WHERE type = 'vip_inactive';
  IF warn_days IS NULL THEN warn_days := 30; END IF;
  IF crit_days IS NULL THEN crit_days := 60; END IF;

  FOR cust IN
    SELECT c.id, c.full_name, c.phone, c.rank, c.total_spent,
           EXTRACT(DAY FROM NOW() - c.last_order_at)::INT as days_since
    FROM customers c
    WHERE c.rank IN ('Vàng', 'Kim cương')
      AND c.last_order_at IS NOT NULL
      AND c.last_order_at < NOW() - (warn_days || ' days')::INTERVAL
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM notifications
      WHERE ref_id = cust.id AND type = 'vip_inactive'
        AND created_at > NOW() - INTERVAL '7 days'
    ) THEN
      INSERT INTO notifications (type, severity, title, message, action_url, action_label, ref_id, ref_type, target_role)
      VALUES (
        'vip_inactive',
        CASE WHEN cust.days_since >= crit_days THEN 'critical' ELSE 'warning' END,
        CASE cust.rank WHEN 'Kim cương' THEN '💎 ' ELSE '🥇 ' END
          || cust.full_name || ' chưa mua ' || cust.days_since || ' ngày',
        'Khách ' || cust.rank || ' — SĐT: ' || COALESCE(cust.phone, 'N/A')
          || ' — Tổng chi: ' || TO_CHAR(cust.total_spent, 'FM999,999,999') || '₫'
          || ' — Chưa mua trong ' || cust.days_since || ' ngày',
        '/customers/' || cust.id,
        'Xem hồ sơ',
        cust.id, 'customer', 'ADMIN'
      );
    END IF;
  END LOOP;
END;
$$ LANGUAGE plpgsql;

-- 4c. Debt Overdue Alerts
CREATE OR REPLACE FUNCTION check_debt_alerts()
RETURNS void AS $$
DECLARE
  debt RECORD;
  warn_days INT;
  crit_days INT;
BEGIN
  SELECT threshold, threshold2 INTO warn_days, crit_days FROM alert_configs WHERE type = 'debt_overdue';
  IF warn_days IS NULL THEN warn_days := 7; END IF;
  IF crit_days IS NULL THEN crit_days := 30; END IF;

  -- Công nợ khách hàng
  FOR debt IN
    SELECT c.id, c.full_name, c.phone,
           SUM(o.debt_amount) as total_debt,
           EXTRACT(DAY FROM NOW() - MIN(o.created_at))::INT as days_overdue
    FROM customers c
    JOIN orders o ON o.customer_id = c.id
    WHERE o.payment_status != 'Đã thanh toán'
      AND o.status = 'Hoàn thành'
      AND o.created_at < NOW() - (warn_days || ' days')::INTERVAL
    GROUP BY c.id, c.full_name, c.phone
    HAVING SUM(o.debt_amount) > 0
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM notifications
      WHERE ref_id = debt.id AND type = 'debt_overdue'
        AND created_at > NOW() - INTERVAL '3 days'
    ) THEN
      INSERT INTO notifications (type, severity, title, message, action_url, action_label, ref_id, ref_type, target_role)
      VALUES (
        'debt_overdue',
        CASE WHEN debt.days_overdue >= crit_days THEN 'critical' ELSE 'warning' END,
        '💰 Công nợ: ' || debt.full_name || ' — ' || TO_CHAR(debt.total_debt, 'FM999,999,999') || '₫',
        'Khách ' || debt.full_name || ' còn nợ ' || TO_CHAR(debt.total_debt, 'FM999,999,999') || '₫'
          || ' — Đã ' || debt.days_overdue || ' ngày chưa thanh toán',
        '/customers/debts',
        'Xem công nợ',
        debt.id, 'customer', 'ADMIN'
      );
    END IF;
  END LOOP;

  -- Công nợ NCC (từ stock_imports)
  FOR debt IN
    SELECT s.id, s.name,
           SUM(si.total_cost - si.paid_amount) as total_debt,
           EXTRACT(DAY FROM NOW() - MIN(si.created_at))::INT as days_overdue
    FROM suppliers s
    JOIN stock_imports si ON si.supplier_id = s.id
    WHERE si.payment_status != 'Đã thanh toán'
      AND si.created_at < NOW() - (warn_days || ' days')::INTERVAL
    GROUP BY s.id, s.name
    HAVING SUM(si.total_cost - si.paid_amount) > 0
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM notifications
      WHERE ref_id = debt.id AND type = 'debt_overdue' AND ref_type = 'supplier'
        AND created_at > NOW() - INTERVAL '3 days'
    ) THEN
      INSERT INTO notifications (type, severity, title, message, action_url, action_label, ref_id, ref_type, target_role)
      VALUES (
        'debt_overdue',
        CASE WHEN debt.days_overdue >= crit_days THEN 'critical' ELSE 'warning' END,
        '🏭 Nợ NCC: ' || debt.name || ' — ' || TO_CHAR(debt.total_debt, 'FM999,999,999') || '₫',
        'Nhà cung cấp ' || debt.name || ' còn nợ ' || TO_CHAR(debt.total_debt, 'FM999,999,999') || '₫'
          || ' — Đã ' || debt.days_overdue || ' ngày',
        '/suppliers/' || debt.id,
        'Xem NCC',
        debt.id, 'supplier', 'ADMIN'
      );
    END IF;
  END LOOP;
END;
$$ LANGUAGE plpgsql;

-- 4d. Birthday Alerts
CREATE OR REPLACE FUNCTION check_birthday_alerts()
RETURNS void AS $$
DECLARE
  cust RECORD;
BEGIN
  FOR cust IN
    SELECT id, full_name, phone, rank
    FROM customers
    WHERE birthday IS NOT NULL
      AND EXTRACT(MONTH FROM birthday) = EXTRACT(MONTH FROM NOW())
      AND EXTRACT(DAY FROM birthday) = EXTRACT(DAY FROM NOW())
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM notifications
      WHERE ref_id = cust.id AND type = 'birthday'
        AND DATE(created_at) = CURRENT_DATE
    ) THEN
      INSERT INTO notifications (type, severity, title, message, action_url, action_label, ref_id, ref_type, target_role)
      VALUES (
        'birthday', 'info',
        '🎂 Sinh nhật hôm nay: ' || cust.full_name,
        'Khách hàng ' || COALESCE(cust.rank, '') || ' ' || cust.full_name
          || ' có sinh nhật hôm nay. Hãy gửi lời chúc!',
        '/customers/' || cust.id,
        'Xem hồ sơ',
        cust.id, 'customer', 'ADMIN'
      );
    END IF;
  END LOOP;
END;
$$ LANGUAGE plpgsql;

-- 4e. Price Margin Alerts
CREATE OR REPLACE FUNCTION check_price_margin_alerts()
RETURNS void AS $$
DECLARE
  product RECORD;
  warn_pct INT;
  crit_pct INT;
BEGIN
  SELECT threshold, threshold2 INTO warn_pct, crit_pct FROM alert_configs WHERE type = 'price_margin';
  IF warn_pct IS NULL THEN warn_pct := 10; END IF;
  IF crit_pct IS NULL THEN crit_pct := 5; END IF;

  FOR product IN
    SELECT p.id, p.name, p.sku, p.cost_price, p.sale_price,
           CASE WHEN p.sale_price > 0
             THEN ROUND(((p.sale_price - p.cost_price)::NUMERIC / p.sale_price) * 100)
             ELSE 0 END as margin_pct
    FROM products p
    WHERE p.is_active = true
      AND p.sale_price > 0
      AND p.cost_price > 0
  LOOP
    IF product.margin_pct <= warn_pct THEN
      IF NOT EXISTS (
        SELECT 1 FROM notifications
        WHERE ref_id = product.id AND type = 'price_margin'
          AND created_at > NOW() - INTERVAL '7 days'
      ) THEN
        INSERT INTO notifications (type, severity, title, message, action_url, action_label, ref_id, ref_type, target_role)
        VALUES (
          'price_margin',
          CASE
            WHEN product.margin_pct <= 0 THEN 'critical'
            WHEN product.margin_pct <= crit_pct THEN 'critical'
            ELSE 'warning' END,
          CASE WHEN product.margin_pct <= 0
            THEN '🔴 Bán lỗ: ' || product.name
            ELSE '⚠️ Margin thấp: ' || product.name END,
          'SKU ' || product.sku || ' — Giá vốn: ' || TO_CHAR(product.cost_price, 'FM999,999,999') || '₫'
            || ' / Giá bán: ' || TO_CHAR(product.sale_price, 'FM999,999,999') || '₫'
            || ' — Margin: ' || product.margin_pct || '%',
          '/products?highlight=' || product.id,
          'Xem sản phẩm',
          product.id, 'product', 'ADMIN'
        );
      END IF;
    END IF;
  END LOOP;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- 5. MASTER CHECK FUNCTION
-- ============================================================
CREATE OR REPLACE FUNCTION run_all_alert_checks()
RETURNS void AS $$
BEGIN
  PERFORM check_low_stock_alerts();
  PERFORM check_vip_inactive_alerts();
  PERFORM check_debt_alerts();
  PERFORM check_birthday_alerts();
  PERFORM check_price_margin_alerts();
END;
$$ LANGUAGE plpgsql;

-- Cron schedules (requires pg_cron extension):
-- Daily at 8:00 AM Vietnam time (1:00 UTC):
-- SELECT cron.schedule('daily-alert-check', '0 1 * * *', 'SELECT run_all_alert_checks()');
-- Every 2 hours for low_stock:
-- SELECT cron.schedule('frequent-stock-check', '0 */2 * * *', 'SELECT check_low_stock_alerts()');

-- ============================================================
-- 6. NEW ORDER TRIGGER → auto notification
-- ============================================================
CREATE OR REPLACE FUNCTION notify_new_order()
RETURNS TRIGGER AS $$
DECLARE
  customer_name TEXT;
BEGIN
  SELECT full_name INTO customer_name FROM customers WHERE id = NEW.customer_id;

  INSERT INTO notifications (type, severity, title, message, action_url, action_label, ref_id, ref_type, target_role)
  VALUES (
    'new_order', 'info',
    '🛒 Đơn hàng mới: ' || NEW.code,
    'Khách: ' || COALESCE(customer_name, 'Khách vãng lai')
      || ' — Tổng: ' || TO_CHAR(NEW.total_amount, 'FM999,999,999') || '₫'
      || ' — Kênh: ' || NEW.sales_channel,
    '/orders/' || NEW.id,
    'Xem đơn hàng',
    NEW.id, 'order', 'ADMIN'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_notify_new_order
AFTER INSERT ON orders
FOR EACH ROW EXECUTE FUNCTION notify_new_order();

-- ============================================================
-- 7. ENABLE REALTIME
-- ============================================================
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
