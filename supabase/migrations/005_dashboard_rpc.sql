-- ============================================================
-- Migration 005: Dashboard RPC functions
-- Server-side aggregation for KPIs, revenue chart, and top entities
-- ============================================================

-- ─────────────────────────────────────────────
-- 1. get_dashboard_kpis(start_date, end_date)
--    Returns: total_revenue, total_orders, low_stock_count
-- ─────────────────────────────────────────────

CREATE OR REPLACE FUNCTION get_dashboard_kpis(
  p_start_date DATE DEFAULT (CURRENT_DATE - INTERVAL '30 days')::DATE,
  p_end_date   DATE DEFAULT CURRENT_DATE
)
RETURNS JSON AS $$
DECLARE
  v_revenue     DECIMAL(15,2);
  v_orders      INT;
  v_low_stock   INT;
BEGIN
  -- Total revenue from completed orders in the date range
  SELECT COALESCE(SUM(total_amount), 0), COUNT(*)
    INTO v_revenue, v_orders
    FROM orders
   WHERE status = 'Completed'
     AND created_at::DATE >= p_start_date
     AND created_at::DATE <= p_end_date;

  -- Low-stock product count (not date-dependent)
  SELECT COUNT(*)
    INTO v_low_stock
    FROM products
   WHERE current_stock <= min_stock;

  RETURN json_build_object(
    'total_revenue',   v_revenue,
    'total_orders',    v_orders,
    'low_stock_count', v_low_stock
  );
END;
$$ LANGUAGE plpgsql STABLE;


-- ─────────────────────────────────────────────
-- 2. get_revenue_chart_data(timeframe)
--    timeframe: '7d' | '30d' | '90d'
--    Returns: JSON array [{ date, revenue }]
-- ─────────────────────────────────────────────

CREATE OR REPLACE FUNCTION get_revenue_chart_data(
  p_timeframe TEXT DEFAULT '7d'
)
RETURNS JSON AS $$
DECLARE
  v_days INT;
BEGIN
  -- Parse timeframe string to number of days
  v_days := CASE p_timeframe
    WHEN '7d'  THEN 7
    WHEN '30d' THEN 30
    WHEN '90d' THEN 90
    ELSE 7
  END;

  RETURN (
    SELECT COALESCE(json_agg(row_to_json(t) ORDER BY t.date), '[]'::json)
    FROM (
      -- Generate a continuous date series so days with 0 revenue still appear
      SELECT
        d.date::DATE                   AS date,
        COALESCE(SUM(o.total_amount), 0) AS revenue
      FROM generate_series(
        CURRENT_DATE - (v_days - 1),
        CURRENT_DATE,
        '1 day'::INTERVAL
      ) AS d(date)
      LEFT JOIN orders o
        ON o.created_at::DATE = d.date::DATE
       AND o.status = 'Completed'
      GROUP BY d.date
      ORDER BY d.date
    ) t
  );
END;
$$ LANGUAGE plpgsql STABLE;


-- ─────────────────────────────────────────────
-- 3. get_top_entities()
--    Returns: { top_customers: [...], top_products: [...] }
-- ─────────────────────────────────────────────

CREATE OR REPLACE FUNCTION get_top_entities()
RETURNS JSON AS $$
DECLARE
  v_customers JSON;
  v_products  JSON;
BEGIN
  -- Top 5 customers by total_spent
  SELECT COALESCE(json_agg(row_to_json(c)), '[]'::json)
    INTO v_customers
    FROM (
      SELECT id, full_name, phone, total_spent, rank
        FROM customers
       ORDER BY total_spent DESC
       LIMIT 5
    ) c;

  -- Top 5 products by quantity sold (from completed orders)
  SELECT COALESCE(json_agg(row_to_json(p)), '[]'::json)
    INTO v_products
    FROM (
      SELECT
        pr.id,
        pr.name,
        pr.sku,
        pr.sale_price,
        COALESCE(SUM(oi.quantity), 0) AS total_sold
      FROM products pr
      LEFT JOIN order_items oi ON oi.product_id = pr.id
      LEFT JOIN orders o       ON o.id = oi.order_id AND o.status = 'Completed'
      GROUP BY pr.id, pr.name, pr.sku, pr.sale_price
      ORDER BY total_sold DESC
      LIMIT 5
    ) p;

  RETURN json_build_object(
    'top_customers', v_customers,
    'top_products',  v_products
  );
END;
$$ LANGUAGE plpgsql STABLE;
