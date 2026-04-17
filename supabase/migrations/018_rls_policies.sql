-- ================================================================
-- 018: Row Level Security Policies
-- Enable RLS on all tables and create access policies
-- ================================================================

-- ── Enable RLS ──
ALTER TABLE users           ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers       ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_notes  ENABLE ROW LEVEL SECURITY;
ALTER TABLE customer_tags   ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories      ENABLE ROW LEVEL SECURITY;
ALTER TABLE products        ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders          ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_items     ENABLE ROW LEVEL SECURITY;
ALTER TABLE payment_logs    ENABLE ROW LEVEL SECURITY;
ALTER TABLE suppliers       ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_imports   ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_import_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications   ENABLE ROW LEVEL SECURITY;
ALTER TABLE alert_configs   ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_settings    ENABLE ROW LEVEL SECURITY;

-- ── Authenticated users: full access ──
-- (Fine-grained role-based policies can be added later)

CREATE POLICY "auth_all" ON users
  FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "auth_all" ON customers
  FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "auth_all" ON customer_notes
  FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "auth_all" ON customer_tags
  FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "auth_all" ON categories
  FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "auth_all" ON products
  FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "auth_all" ON orders
  FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "auth_all" ON order_items
  FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "auth_all" ON payment_logs
  FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "auth_all" ON suppliers
  FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "auth_all" ON stock_imports
  FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "auth_all" ON stock_import_items
  FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "auth_all" ON stock_movements
  FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "auth_all" ON notifications
  FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "auth_all" ON alert_configs
  FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "auth_all" ON app_settings
  FOR ALL USING (auth.role() = 'authenticated');

-- ── Admin-only: write to settings & user management ──
CREATE POLICY "admin_write_settings" ON app_settings
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'ADMIN')
  );

CREATE POLICY "admin_write_alerts" ON alert_configs
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'ADMIN')
  );
