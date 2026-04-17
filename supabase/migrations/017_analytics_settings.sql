-- ================================================================
-- 017: Analytics Engine & Settings/User Management
-- StockMate Pro — Final Sprint
-- ================================================================

-- ============================================================
-- 1. ANALYTICS RPC — Dashboard KPIs
-- ============================================================
CREATE OR REPLACE FUNCTION get_dashboard_kpis(
  p_start DATE DEFAULT CURRENT_DATE - 30,
  p_end   DATE DEFAULT CURRENT_DATE
)
RETURNS JSON AS $$
DECLARE
  result JSON;
  prev_start DATE := p_start - (p_end - p_start);
  prev_end   DATE := p_start - 1;
BEGIN
  SELECT json_build_object(
    'revenue_current', (
      SELECT COALESCE(SUM(total_amount), 0) FROM orders
      WHERE status = 'Hoàn thành' AND DATE(created_at) BETWEEN p_start AND p_end
    ),
    'revenue_prev', (
      SELECT COALESCE(SUM(total_amount), 0) FROM orders
      WHERE status = 'Hoàn thành' AND DATE(created_at) BETWEEN prev_start AND prev_end
    ),
    'profit_current', (
      SELECT COALESCE(SUM(oi.profit), 0)
      FROM order_items oi JOIN orders o ON o.id = oi.order_id
      WHERE o.status = 'Hoàn thành' AND DATE(o.created_at) BETWEEN p_start AND p_end
    ),
    'orders_current', (
      SELECT COUNT(*) FROM orders WHERE DATE(created_at) BETWEEN p_start AND p_end
    ),
    'orders_completed', (
      SELECT COUNT(*) FROM orders
      WHERE status = 'Hoàn thành' AND DATE(created_at) BETWEEN p_start AND p_end
    ),
    'orders_cancelled', (
      SELECT COUNT(*) FROM orders
      WHERE status = 'Đã huỷ' AND DATE(created_at) BETWEEN p_start AND p_end
    ),
    'new_customers', (
      SELECT COUNT(*) FROM customers WHERE DATE(created_at) BETWEEN p_start AND p_end
    ),
    'returning_customers', (
      SELECT COUNT(DISTINCT customer_id) FROM orders
      WHERE status = 'Hoàn thành' AND DATE(created_at) BETWEEN p_start AND p_end
        AND customer_id IN (
          SELECT DISTINCT customer_id FROM orders
          WHERE created_at < p_start AND status = 'Hoàn thành'
        )
    ),
    'total_debt', (
      SELECT COALESCE(SUM(debt_amount), 0) FROM orders
      WHERE payment_status != 'Đã thanh toán' AND status = 'Hoàn thành'
    ),
    'low_stock_count', (
      SELECT COUNT(*) FROM products
      WHERE current_stock <= min_stock AND is_active = true
    ),
    'inventory_value', (
      SELECT COALESCE(SUM(current_stock * cost_price), 0)
      FROM products WHERE is_active = true
    ),
    'avg_order_value', (
      SELECT COALESCE(AVG(total_amount), 0) FROM orders
      WHERE status = 'Hoàn thành' AND DATE(created_at) BETWEEN p_start AND p_end
    )
  ) INTO result;
  RETURN result;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- 2. ANALYTICS RPC — Revenue Chart
-- ============================================================
CREATE OR REPLACE FUNCTION get_revenue_chart(
  p_timeframe VARCHAR DEFAULT '30d'
)
RETURNS TABLE (
  period    TEXT,
  revenue   BIGINT,
  profit    BIGINT,
  orders    BIGINT,
  avg_order BIGINT
) AS $$
DECLARE
  interval_val  INTERVAL;
  trunc_format  TEXT;
  date_format   TEXT;
BEGIN
  interval_val := CASE p_timeframe
    WHEN '7d'  THEN INTERVAL '7 days'
    WHEN '30d' THEN INTERVAL '30 days'
    WHEN '3m'  THEN INTERVAL '3 months'
    WHEN '6m'  THEN INTERVAL '6 months'
    WHEN '1y'  THEN INTERVAL '1 year'
    ELSE INTERVAL '30 days'
  END;
  trunc_format := CASE p_timeframe
    WHEN '1y' THEN 'month' WHEN '6m' THEN 'month' WHEN '3m' THEN 'week' ELSE 'day'
  END;
  date_format := CASE p_timeframe
    WHEN '1y' THEN 'MM/YYYY' WHEN '6m' THEN 'MM/YYYY' ELSE 'DD/MM'
  END;

  RETURN QUERY
  SELECT
    TO_CHAR(DATE_TRUNC(trunc_format, o.created_at), date_format) as period,
    COALESCE(SUM(o.total_amount), 0)::BIGINT as revenue,
    COALESCE(SUM(oi_sum.total_profit), 0)::BIGINT as profit,
    COUNT(o.id)::BIGINT as orders,
    COALESCE(AVG(o.total_amount), 0)::BIGINT as avg_order
  FROM orders o
  LEFT JOIN (
    SELECT order_id, SUM(order_items.profit) as total_profit FROM order_items GROUP BY order_id
  ) oi_sum ON oi_sum.order_id = o.id
  WHERE o.status = 'Hoàn thành' AND o.created_at >= NOW() - interval_val
  GROUP BY DATE_TRUNC(trunc_format, o.created_at)
  ORDER BY DATE_TRUNC(trunc_format, o.created_at) ASC;
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- 3. ANALYTICS RPC — Top Entities
-- ============================================================
CREATE OR REPLACE FUNCTION get_top_entities(
  p_limit INT DEFAULT 10,
  p_start DATE DEFAULT CURRENT_DATE - 30,
  p_end   DATE DEFAULT CURRENT_DATE
)
RETURNS JSON AS $$
BEGIN
  RETURN json_build_object(
    'top_customers', (
      SELECT json_agg(t) FROM (
        SELECT c.id, c.full_name, c.phone, c.rank, c.total_spent, c.order_count,
               COALESCE(SUM(o.total_amount), 0) as period_spent,
               COUNT(o.id) as period_orders
        FROM customers c
        LEFT JOIN orders o ON o.customer_id = c.id
          AND o.status = 'Hoàn thành' AND DATE(o.created_at) BETWEEN p_start AND p_end
        GROUP BY c.id ORDER BY period_spent DESC LIMIT p_limit
      ) t
    ),
    'top_products', (
      SELECT json_agg(t) FROM (
        SELECT p.id, p.name, p.sku, p.image_url, p.sale_price, p.cost_price,
               COALESCE(SUM(oi.quantity), 0) as total_sold,
               COALESCE(SUM(oi.total), 0) as total_revenue,
               COALESCE(SUM(oi.profit), 0) as total_profit
        FROM products p
        LEFT JOIN order_items oi ON oi.product_id = p.id
        LEFT JOIN orders o ON o.id = oi.order_id
          AND o.status = 'Hoàn thành' AND DATE(o.created_at) BETWEEN p_start AND p_end
        GROUP BY p.id ORDER BY total_sold DESC LIMIT p_limit
      ) t
    ),
    'revenue_by_channel', (
      SELECT json_agg(t) FROM (
        SELECT sales_channel as channel, COUNT(*) as order_count,
               SUM(total_amount) as revenue,
               ROUND(SUM(total_amount)::DECIMAL / NULLIF(SUM(SUM(total_amount)) OVER (), 0) * 100, 1) as percentage
        FROM orders WHERE status = 'Hoàn thành' AND DATE(created_at) BETWEEN p_start AND p_end
        GROUP BY sales_channel ORDER BY revenue DESC
      ) t
    ),
    'revenue_by_category', (
      SELECT json_agg(t) FROM (
        SELECT c.name as category, COALESCE(SUM(oi.total), 0) as revenue,
               COALESCE(SUM(oi.quantity), 0) as units_sold
        FROM categories c
        LEFT JOIN products p ON p.category_id = c.id
        LEFT JOIN order_items oi ON oi.product_id = p.id
        LEFT JOIN orders o ON o.id = oi.order_id
          AND o.status = 'Hoàn thành' AND DATE(o.created_at) BETWEEN p_start AND p_end
        GROUP BY c.id, c.name ORDER BY revenue DESC
      ) t
    ),
    'rank_distribution', (
      SELECT json_agg(t) FROM (
        SELECT rank, COUNT(*) as count FROM customers
        GROUP BY rank
        ORDER BY CASE rank WHEN 'Kim cương' THEN 1 WHEN 'Vàng' THEN 2 WHEN 'Bạc' THEN 3 ELSE 4 END
      ) t
    )
  );
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- 4. ANALYTICS RPC — Profit Report
-- ============================================================
CREATE OR REPLACE FUNCTION get_profit_report(
  p_start DATE DEFAULT DATE_TRUNC('month', CURRENT_DATE)::DATE,
  p_end   DATE DEFAULT CURRENT_DATE
)
RETURNS JSON AS $$
BEGIN
  RETURN json_build_object(
    'gross_revenue', (
      SELECT COALESCE(SUM(total_amount), 0) FROM orders
      WHERE status = 'Hoàn thành' AND DATE(created_at) BETWEEN p_start AND p_end
    ),
    'total_cogs', (
      SELECT COALESCE(SUM(oi.quantity * oi.cost_price), 0)
      FROM order_items oi JOIN orders o ON o.id = oi.order_id
      WHERE o.status = 'Hoàn thành' AND DATE(o.created_at) BETWEEN p_start AND p_end
    ),
    'gross_profit', (
      SELECT COALESCE(SUM(oi.profit), 0)
      FROM order_items oi JOIN orders o ON o.id = oi.order_id
      WHERE o.status = 'Hoàn thành' AND DATE(o.created_at) BETWEEN p_start AND p_end
    ),
    'import_costs', (
      SELECT COALESCE(SUM(total_cost), 0) FROM stock_imports
      WHERE status = 'Hoàn thành' AND DATE(created_at) BETWEEN p_start AND p_end
    ),
    'product_margins', (
      SELECT json_agg(t) FROM (
        SELECT p.name, p.sku, SUM(oi.quantity) as sold,
               SUM(oi.total) as revenue, SUM(oi.profit) as profit,
               ROUND(SUM(oi.profit)::DECIMAL / NULLIF(SUM(oi.total), 0) * 100, 1) as margin_pct
        FROM products p
        JOIN order_items oi ON oi.product_id = p.id
        JOIN orders o ON o.id = oi.order_id
        WHERE o.status = 'Hoàn thành' AND DATE(o.created_at) BETWEEN p_start AND p_end
        GROUP BY p.id, p.name, p.sku ORDER BY margin_pct ASC LIMIT 20
      ) t
    )
  );
END;
$$ LANGUAGE plpgsql;

-- ============================================================
-- 5. APP SETTINGS TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS app_settings (
  key        VARCHAR(100) PRIMARY KEY,
  value      TEXT,
  type       VARCHAR(20) DEFAULT 'string',
  label      VARCHAR(200),
  group_name VARCHAR(50)
);

INSERT INTO app_settings (key, value, type, label, group_name) VALUES
  ('app_name',        'StockMate Pro',       'string',  'Tên ứng dụng',         'general'),
  ('app_logo_url',    '',                    'string',  'Logo URL',             'general'),
  ('currency',        'VND',                 'string',  'Đơn vị tiền tệ',       'general'),
  ('timezone',        'Asia/Ho_Chi_Minh',    'string',  'Múi giờ',              'general'),
  ('invoice_footer',  'Cảm ơn quý khách!',  'string',  'Chân trang hóa đơn',   'invoice'),
  ('invoice_phone',   '',                    'string',  'SĐT trên hóa đơn',     'invoice'),
  ('invoice_address', '',                    'string',  'Địa chỉ trên hóa đơn', 'invoice'),
  ('low_stock_email', 'true',                'boolean', 'Email cảnh báo kho',   'alerts'),
  ('debt_reminder_days', '7',               'number',  'Nhắc nợ sau X ngày',   'alerts')
ON CONFLICT DO NOTHING;
